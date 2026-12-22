// Read the practice vault from disk the way the browser reads a chosen folder.
import { join } from "node:path";
import { type VFile, type Vault, indexVault, scanNote } from "../src/lib/vault";

export const VAULT_DIR = join(import.meta.dir, "vault");

export const memoryFile = (path: string, text = "", mtime = 0): VFile => {
  const name = path.split("/").pop()!;
  return { path, name, mtime, file: async () => new File([text], name, { lastModified: mtime }) };
};

export async function scanned(files: VFile[], name = "Test"): Promise<Vault> {
  const vault = indexVault(name, files);
  for (const path of vault.notes.keys()) await scanNote(vault, path);
  return vault;
}

export async function practiceVault(): Promise<Vault> {
  const files: VFile[] = [];
  for await (const found of new Bun.Glob("**/*").scan(VAULT_DIR)) {
    const path = found.normalize("NFC");
    const text = path.endsWith(".md") ? await Bun.file(join(VAULT_DIR, found)).text() : "";
    files.push(memoryFile(path, text, 1));
  }
  return scanned(files, "vault");
}
