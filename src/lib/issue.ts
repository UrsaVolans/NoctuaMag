// An issue is a list of notes in reading order.
import type { Note, Vault } from "./vault";

export type Issue = { title: string; order: string[]; folder?: string };

export const dateKey = (n: Pick<Note, "created" | "mtime">) =>
  (n.created ? +new Date(n.created) : n.mtime) || 0;

export function folderIssue(vault: Vault, folder: string, sort: "date" | "abc"): Issue {
  const list = [...vault.notes.values()].filter((n) => n.folder === folder);
  list.sort(
    sort === "abc"
      ? (a, b) => a.title.localeCompare(b.title, "en")
      : (a, b) => dateKey(b) - dateKey(a),
  );
  return {
    title: folder ? folder.split("/").pop()! : vault.name,
    order: list.map((n) => n.path),
    folder,
  };
}
