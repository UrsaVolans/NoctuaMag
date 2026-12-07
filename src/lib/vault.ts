// Чтение хранилища прямо в браузере: файлы не покидают устройство и не
// сохраняются на сервере. Храним в памяти только «оглавление»: имена,
// даты и связи между заметками. Текст читается, когда заметку открывают.
import { parse as parseYaml } from "yaml";

export type VFile = {
  path: string;
  name: string;
  mtime: number;
  file: () => Promise<File>;
};

export type Note = {
  path: string;
  title: string;
  folder: string;
  mtime: number;
  created?: string;
  aliases: string[];
  links: string[];
  order: string[];
};

export type Vault = {
  name: string;
  notes: Map<string, Note>;
  files: Map<string, VFile>;
  byName: Map<string, string>;
  backlinks: Map<string, Set<string>>;
};

const SKIP = new Set([".obsidian", ".trash", ".git", "node_modules", "Trash", ".DS_Store"]);

type DirHandle = {
  name: string;
  values(): AsyncIterable<{ kind: "file" | "directory"; name: string } & Record<string, unknown>>;
};

export async function filesFromHandle(root: DirHandle): Promise<VFile[]> {
  const out: VFile[] = [];
  async function walk(dir: DirHandle, prefix: string) {
    for await (const entry of dir.values()) {
      if (SKIP.has(entry.name) || entry.name.startsWith(".")) continue;
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.kind === "directory") {
        await walk(entry as unknown as DirHandle, path);
      } else {
        const h = entry as unknown as { getFile: () => Promise<File> };
        out.push({ path, name: entry.name, mtime: 0, file: () => h.getFile() });
      }
    }
  }
  await walk(root, "");
  return out;
}

export function filesFromList(list: FileList): { name: string; files: VFile[] } {
  const files: VFile[] = [];
  let name = "Хранилище";
  for (const f of Array.from(list)) {
    const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    const parts = rel.split("/");
    if (parts.length > 1) name = parts[0];
    const path = parts.slice(1).join("/") || f.name;
    if (parts.some((p) => SKIP.has(p) || p.startsWith("."))) continue;
    files.push({ path, name: f.name, mtime: f.lastModified, file: async () => f });
  }
  return { name, files };
}

const stem = (name: string) => name.replace(/\.md$/i, "");
const key = (s: string) => s.normalize("NFC").toLowerCase().trim();

export function splitFrontmatter(text: string): { data: Record<string, unknown>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return { data: {}, body: text };
  let data: Record<string, unknown> = {};
  try {
    const parsed = parseYaml(m[1]);
    if (parsed && typeof parsed === "object") data = parsed as Record<string, unknown>;
  } catch {
    data = {};
  }
  return { data, body: text.slice(m[0].length) };
}

const asList = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(String) : typeof v === "string" && v ? [v] : [];

export function linkTarget(raw: string): string {
  return raw.split("|")[0].split("#")[0].split("^")[0].trim();
}

export function resolve(vault: Pick<Vault, "byName" | "notes">, raw: string): string | undefined {
  const t = linkTarget(raw);
  if (!t) return undefined;
  const direct = t.endsWith(".md") ? t : `${t}.md`;
  if (vault.notes.has(direct)) return direct;
  const base = t.split("/").pop() ?? t;
  return vault.byName.get(key(stem(base)));
}

export function findFile(vault: Vault, raw: string): VFile | undefined {
  const t = linkTarget(raw);
  const base = (t.split("/").pop() ?? t).normalize("NFC").toLowerCase();
  return vault.files.get(base);
}

const WIKI = /!?\[\[([^\]\n]+?)\]\]/g;
const MDLINK = /\[[^\]\n]*\]\(([^)\s]+\.md)\)/g;

export async function buildVault(
  name: string,
  files: VFile[],
  onProgress?: (done: number, total: number) => void,
): Promise<Vault> {
  const notes = new Map<string, Note>();
  const byName = new Map<string, string>();
  const fileMap = new Map<string, VFile>();
  const md = files.filter((f) => /\.md$/i.test(f.name));
  for (const f of files) fileMap.set(f.name.normalize("NFC").toLowerCase(), f);
  for (const f of md) {
    const n: Note = {
      path: f.path,
      title: stem(f.name),
      folder: f.path.includes("/") ? f.path.slice(0, f.path.lastIndexOf("/")) : "",
      mtime: f.mtime,
      aliases: [],
      links: [],
      order: [],
    };
    notes.set(f.path, n);
    if (!byName.has(key(n.title))) byName.set(key(n.title), f.path);
  }
  const raw = new Map<string, string[]>();
  const rawBody = new Map<string, string[]>();
  let done = 0;
  const BATCH = 24;
  for (let i = 0; i < md.length; i += BATCH) {
    await Promise.all(
      md.slice(i, i + BATCH).map(async (f) => {
        const file = await f.file();
        const text = await file.text();
        const n = notes.get(f.path)!;
        n.mtime = file.lastModified || n.mtime;
        const { data, body } = splitFrontmatter(text);
        n.aliases = asList(data.aliases);
        if (data.created) n.created = String(data.created).slice(0, 10);
        const inBody: string[] = [];
        for (const m of body.replace(/%%[\s\S]*?%%/g, "").matchAll(WIKI)) inBody.push(m[1]);
        for (const m of body.matchAll(MDLINK)) inBody.push(decodeURIComponent(m[1]));
        const fm: string[] = [];
        for (const m of `${asList(data.up).join(" ")} ${asList(data.related).join(" ")}`.matchAll(
          WIKI,
        ))
          fm.push(m[1]);
        rawBody.set(f.path, inBody);
        raw.set(f.path, [...inBody, ...fm]);
        done++;
      }),
    );
    onProgress?.(done, md.length);
  }
  for (const n of notes.values()) {
    for (const a of n.aliases) if (!byName.has(key(a))) byName.set(key(a), n.path);
  }
  const backlinks = new Map<string, Set<string>>();
  const v = { byName, notes };
  for (const [path, list] of raw) {
    const out = new Set<string>();
    for (const r of list) {
      const target = resolve(v, r);
      if (target && target !== path) out.add(target);
    }
    const note = notes.get(path)!;
    note.links = [...out];
    const ord: string[] = [];
    for (const r of rawBody.get(path) ?? []) {
      const t = resolve(v, r);
      if (t && t !== path && !ord.includes(t)) ord.push(t);
    }
    note.order = ord;
    for (const t of out) {
      if (!backlinks.has(t)) backlinks.set(t, new Set());
      backlinks.get(t)!.add(path);
    }
  }
  return { name, notes, files: fileMap, byName, backlinks };
}

export function rubricOf(path: string): string {
  const top = path.split("/")[0];
  const map: Record<string, string> = {
    Atlas: "Знания",
    Calendar: "Хроника",
    Efforts: "Дела",
    "+": "Входящие",
    x: "Служебное",
  };
  return map[top] ?? "Заметки";
}

const KINDS: Record<string, string> = {
  idea: "Идея",
  insight: "Инсайт",
  question: "Вопрос",
  quote: "Цитата",
  symbol: "Символ",
  arc: "Серия снов",
  dream: "Сон",
  note: "Заметка",
  book: "Книга",
  movie: "Фильм",
  series: "Сериал",
  article: "Статья",
  talk: "Доклад",
  course: "Курс",
  podcast: "Подкаст",
  exhibition: "Выставка",
  practice: "Практика",
  method: "Метод",
  reference: "Справка",
  resource: "Ресурс",
  prompt: "Промпт",
  list: "Список",
  paper: "Исследование",
  kit: "Набор",
  daily: "День",
  raw: "Расшифровка",
  claude: "От Claude",
};

export function splitTitle(title: string): { title: string; kind?: string } {
  const m = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(title);
  if (m && KINDS[m[2].toLowerCase()]) return { title: m[1], kind: KINDS[m[2].toLowerCase()] };
  return { title };
}
