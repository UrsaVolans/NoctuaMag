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
  scanned: Set<string>;
  byPath?: Map<string, VFile>;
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

// Шаг 1 — мгновенно: оглавление из одних имён файлов, без чтения текста.
export function indexVault(name: string, files: VFile[]): Vault {
  const notes = new Map<string, Note>();
  const byName = new Map<string, string>();
  const fileMap = new Map<string, VFile>();
  for (const f of files) fileMap.set(f.name.normalize("NFC").toLowerCase(), f);
  for (const f of files) {
    if (!/\.md$/i.test(f.name)) continue;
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
  const byPath = new Map(files.map((f) => [f.path, f] as const));
  return { name, notes, files: fileMap, byName, backlinks: new Map(), scanned: new Set(), byPath };
}

// Разбор одной заметки: даты, псевдонимы, связи. Текст не сохраняется.
export async function scanNote(vault: Vault, path: string): Promise<void> {
  if (vault.scanned.has(path)) return;
  const n = vault.notes.get(path);
  const f = vault.byPath?.get(path) ?? [...vault.files.values()].find((x) => x.path === path);
  if (!n || !f) return;
  vault.scanned.add(path);
  const file = await f.file();
  const text = await file.text();
  n.mtime = file.lastModified || n.mtime;
  const { data, body } = splitFrontmatter(text);
  n.aliases = asList(data.aliases);
  for (const al of n.aliases) if (!vault.byName.has(key(al))) vault.byName.set(key(al), n.path);
  if (data.created) n.created = String(data.created).slice(0, 10);
  const inBody: string[] = [];
  for (const m of body.replace(/%%[\s\S]*?%%/g, "").matchAll(WIKI)) inBody.push(m[1]);
  for (const m of body.matchAll(MDLINK)) inBody.push(decodeURIComponent(m[1]));
  const fm: string[] = [];
  for (const m of `${asList(data.up).join(" ")} ${asList(data.related).join(" ")}`.matchAll(WIKI))
    fm.push(m[1]);
  const out = new Set<string>();
  const ord: string[] = [];
  for (const r of inBody) {
    const t = resolve(vault, r);
    if (t && t !== path && !ord.includes(t)) ord.push(t);
  }
  for (const r of [...inBody, ...fm]) {
    const t = resolve(vault, r);
    if (t && t !== path) out.add(t);
  }
  n.links = [...out];
  n.order = ord;
  for (const t of out) {
    if (!vault.backlinks.has(t)) vault.backlinks.set(t, new Set());
    vault.backlinks.get(t)!.add(path);
  }
}

// Шаг 2 — тихо в фоне: разбираем остальные заметки пачками, уступая место
// интерфейсу. Сначала — те, что сейчас нужнее (priority).
export async function scanInBackground(
  vault: Vault,
  priority: () => string[],
  onProgress: (done: number, total: number) => void,
  signal: { stopped: boolean },
): Promise<void> {
  const all = [...vault.notes.keys()];
  let i = 0;
  const BATCH = 32;
  while (!signal.stopped && vault.scanned.size < all.length) {
    const batch: string[] = [];
    for (const p of priority()) {
      if (batch.length >= BATCH) break;
      if (!vault.scanned.has(p) && vault.notes.has(p)) batch.push(p);
    }
    while (batch.length < BATCH && i < all.length) {
      if (!vault.scanned.has(all[i]) && !batch.includes(all[i])) batch.push(all[i]);
      i++;
    }
    if (!batch.length) break;
    await Promise.all(batch.map((p) => scanNote(vault, p).catch(() => undefined)));
    onProgress(vault.scanned.size, all.length);
    await new Promise((r) => setTimeout(r, 0));
  }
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
