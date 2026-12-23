// Read the vault directly in the browser. Files stay on the device and are never
// stored on the server. Keep only the index in memory: titles,,
// dates, and links. Read the text when a note opens.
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
  let name = "Vault";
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

// Split "Note|label". Inside a table Obsidian writes the bar as "\\|".
export function splitLink(inner: string): [target: string, label?: string] {
  const [target, label] = inner.split(/\\?\|/);
  return [target, label];
}

// Decode an address such as "My%20note.md". A bare "%" is kept as written.
export function decodeAddress(address: string): string {
  try {
    return decodeURIComponent(address);
  } catch {
    return address;
  }
}

// Comments, fenced code and inline code, whichever starts first.
const COMMENT_OR_CODE =
  /%%[\s\S]*?%%|^[ \t>]*(?:(?:[-*+]|\d+\.)[ \t]+)?(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^[ \t>]*\1[`~]*[ \t]*$|$(?![\s\S]))|(?<!`)(`+)(?!`)[^\n]*?[^`\n]\2(?!`)/gm;

// Remove comments and pass every piece of code to a function that replaces it.
export function replaceCode(text: string, replace: (code: string) => string): string {
  return text.replace(COMMENT_OR_CODE, (m) => (m.startsWith("%%") ? "" : replace(m)));
}

export function linkTarget(raw: string): string {
  return splitLink(raw)[0].split("#")[0].split("^")[0].trim();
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
// A Markdown link to a note: "[label](Folder/My%20note%20(idea).md#part)", without web addresses.
export const NOTE_LINK =
  /(?<!!)\[([^[\]\n]*)\]\(<?(?![a-z][a-z\d+.-]*:|\/\/)((?:[^()<>\s]|\([^()\s]*\))+\.md)(#[^()<>\s]*)?>?(?:\s+"[^"\n]*")?\)/gi;

// Build the initial index from filenames without reading note contents.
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

// Parse dates, aliases, and links. Discard the note text.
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
  const prose = replaceCode(body, () => " ");
  for (const m of prose.matchAll(WIKI)) inBody.push(m[1]);
  for (const m of prose.matchAll(NOTE_LINK)) inBody.push(decodeAddress(m[2]));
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

// Parse the remaining notes in batches, yielding to the interface
// and prioritizing the notes needed first (priority).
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
  if (!path.includes("/")) return "Notes";
  const top = path.split("/")[0];
  const map: Record<string, string> = {
    Atlas: "Knowledge",
    Calendar: "Chronicle",
    Efforts: "Projects",
    "+": "Inbox",
    x: "System",
  };
  return map[top] ?? top;
}

const KINDS: Record<string, string> = {
  idea: "Idea",
  insight: "Insight",
  question: "Question",
  quote: "Quote",
  symbol: "Symbol",
  arc: "Dream series",
  dream: "Dream",
  note: "Note",
  book: "Book",
  movie: "Film",
  series: "Series",
  article: "Article",
  talk: "Talk",
  course: "Course",
  podcast: "Podcast",
  exhibition: "Exhibition",
  practice: "Practice",
  method: "Method",
  reference: "Reference",
  resource: "Resource",
  prompt: "Prompt",
  list: "List",
  paper: "Research",
  kit: "Kit",
  daily: "Day",
  raw: "Transcript",
  claude: "From Claude",
};

export function splitTitle(title: string): { title: string; kind?: string } {
  const m = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(title);
  if (m && KINDS[m[2].toLowerCase()]) return { title: m[1], kind: KINDS[m[2].toLowerCase()] };
  return { title };
}
