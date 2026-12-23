import { describe, expect, test } from "bun:test";
import { memoryFile as file, practiceVault, scanned } from "../../fixtures/practice-vault";
import {
  filesFromList,
  findFile,
  indexVault,
  linkTarget,
  resolve,
  rubricOf,
  scanInBackground,
  splitFrontmatter,
  splitTitle,
} from "./vault";

describe("metadata", () => {
  test("is separated from the text", () => {
    const { data, body } = splitFrontmatter("---\ntags: [a, b]\n---\nText\n---\nmore");
    expect(data).toEqual({ tags: ["a", "b"] });
    expect(body).toBe("Text\n---\nmore");
  });
  test("works with Windows line endings", () => {
    const { data, body } = splitFrontmatter("---\r\na: 1\r\n---\r\nText");
    expect(data).toEqual({ a: 1 });
    expect(body).toBe("Text");
  });
  test("may be absent, and a rule in the text is left alone", () => {
    expect(splitFrontmatter("Text\n---\nmore")).toEqual({ data: {}, body: "Text\n---\nmore" });
  });
  test("that cannot be read does not hide the text", () => {
    expect(splitFrontmatter("---\na: [1\n---\nText")).toEqual({ data: {}, body: "Text" });
  });
  test("gives a note its date and aliases", async () => {
    const v = await scanned([
      file("A.md", "---\ncreated: 2026-03-01\naliases: One\n---\n"),
      file("B.md", "---\naliases: [Two, Three]\n---\n", 5),
    ]);
    expect(v.notes.get("A.md")).toMatchObject({ created: "2026-03-01", aliases: ["One"] });
    expect(v.notes.get("B.md")).toMatchObject({ mtime: 5, aliases: ["Two", "Three"] });
    expect(v.notes.get("B.md")!.created).toBeUndefined();
  });
});

describe("links", () => {
  test("point to a note without its label, section or block", () => {
    expect(linkTarget("Note|label")).toBe("Note");
    expect(linkTarget("Note#Part|label")).toBe("Note");
    expect(linkTarget("Note^block")).toBe("Note");
    expect(linkTarget("Note\\|label in a table")).toBe("Note");
  });
  test("find notes by path, by name in any case, and by alias", async () => {
    const v = await scanned([file("F/Note.md", "---\naliases: [Other]\n---\n")]);
    for (const link of ["F/Note", "F/Note.md", "Note", "nOTE", "Old/Note", "other"])
      expect(resolve(v, link)).toBe("F/Note.md");
    expect(resolve(v, "Missing")).toBeUndefined();
    expect(resolve(v, "#Section")).toBeUndefined();
  });
  test("match composed and decomposed letters", () => {
    const v = indexVault("V", [file("Чай.md".normalize("NFD"))]);
    expect(resolve(v, "Чай".normalize("NFC"))).toBe("Чай.md".normalize("NFD"));
  });
  test("are collected once, from text and metadata, without self links", async () => {
    const v = await scanned([
      file("A.md", '---\nup: "[[C]]"\n---\n[[B]] [[B|again]] [[A]] [[Nowhere]] [d](D%20d.md)'),
      file("B.md"),
      file("C.md"),
      file("D d.md"),
    ]);
    expect(v.notes.get("A.md")!.links.sort()).toEqual(["B.md", "C.md", "D d.md"]);
    expect(v.notes.get("A.md")!.order).toEqual(["B.md", "D d.md"]);
    expect([...v.backlinks.get("B.md")!]).toEqual(["A.md"]);
    expect(v.backlinks.has("A.md")).toBe(false);
  });
  test("inside comments are ignored", async () => {
    const v = await scanned([file("A.md", "%% [[B]] %%"), file("B.md")]);
    expect(v.notes.get("A.md")!.links).toEqual([]);
  });
});

describe("unusual notes", () => {
  test("an address with a bare percent sign does not stop indexing", async () => {
    const v = await scanned([file("A.md", "[x](100%.md) [[B]]"), file("B.md"), file("100%.md")]);
    expect(v.notes.get("A.md")!.links.sort()).toEqual(["100%.md", "B.md"]);
  });
  test("links inside code are examples, not links", async () => {
    const v = await scanned([
      file("A.md", "`[[B]]`\n```\n[[B]]\n```\n[[C]]"),
      file("B.md"),
      file("C.md"),
    ]);
    expect(v.notes.get("A.md")!.links).toEqual(["C.md"]);
  });
});

describe("duplicate names", () => {
  test("a short link opens the first note, a full path opens the exact one", () => {
    const v = indexVault("V", [file("One/Same.md"), file("Two/Same.md")]);
    expect(v.notes.size).toBe(2);
    expect(resolve(v, "Same")).toBe("One/Same.md");
    expect(resolve(v, "Two/Same")).toBe("Two/Same.md");
  });
  test("a real name is stronger than an alias", async () => {
    const v = await scanned([file("A.md", "---\naliases: [B]\n---\n"), file("F/B.md")]);
    expect(resolve(v, "B")).toBe("F/B.md");
  });
});

describe("titles", () => {
  test("a known type becomes a label", () => {
    expect(splitTitle("Patience (idea)")).toEqual({ title: "Patience", kind: "Idea" });
    expect(splitTitle("Patience (IDEA)").kind).toBe("Idea");
    expect(splitTitle("Chat (claude)").kind).toBe("From Claude");
  });
  test("other brackets stay in the title", () => {
    expect(splitTitle("Rome (Italy)")).toEqual({ title: "Rome (Italy)" });
    expect(splitTitle("(idea) first")).toEqual({ title: "(idea) first" });
  });
  test("sections use built-in names or the folder's own name", () => {
    expect(rubricOf("Atlas/Ideas/A.md")).toBe("Knowledge");
    expect(rubricOf("Letters/A.md")).toBe("Letters");
    expect(rubricOf("A.md")).toBe("Notes");
  });
});

describe("files", () => {
  test("service folders are skipped and the vault takes the folder's name", () => {
    const list = ["V/A.md", "V/.obsidian/x.json", "V/F/.hidden.md", "V/F/b.png"].map((path) =>
      Object.defineProperty(new File([""], path.split("/").pop()!), "webkitRelativePath", {
        value: path,
      }),
    );
    const { name, files } = filesFromList(list as unknown as FileList);
    expect(name).toBe("V");
    expect(files.map((f) => f.path)).toEqual(["A.md", "F/b.png"]);
  });
  test("pictures are found by name in any case", () => {
    const v = indexVault("V", [file("img/Fog.JPG")]);
    expect(findFile(v, "fog.jpg|300")?.path).toBe("img/Fog.JPG");
  });
});

describe("background indexing", () => {
  test("reads the needed notes first and reaches the end", async () => {
    const files = Array.from({ length: 70 }, (_, i) => file(`${i}.md`));
    const v = indexVault("V", files);
    const steps: number[] = [];
    let first: string[] = [];
    await scanInBackground(
      v,
      () => ["69.md"],
      (done) => {
        if (!steps.length) first = [...v.scanned];
        steps.push(done);
      },
      { stopped: false },
    );
    expect(first).toContain("69.md");
    expect(steps).toEqual([32, 64, 70]);
  });
});

describe("practice vault", () => {
  test("is read in full", async () => {
    const v = await practiceVault();
    expect(v.notes.size).toBe(30);
    expect(v.scanned.size).toBe(30);
    expect(resolve(v, "The keeper")).toBe("Atlas/People/Tomas Vale.md");
    expect(resolve(v, "Lamp oil")).toBeUndefined();
    expect(v.notes.get("Letters/Letters from the harbour (list).md")!.order).toEqual([
      "Letters/Letter one, the arrival.md",
      "Letters/Letter two, the storm.md",
      "Letters/Letter three, the lamp.md",
      "Letters/Letter four, the answer.md",
    ]);
  });
});
