import { describe, expect, test } from "bun:test";
import { memoryFile as file, scanned } from "../../fixtures/practice-vault";
import { prepareBody } from "./render";

const vault = await scanned([
  file("F/Tea (idea).md"),
  file("img/one.jpg"),
  file("img/two.png"),
  file("img/with space.jpg"),
]);
const prepare = (text: string) => prepareBody(text, vault);

describe("lead picture", () => {
  test("is the first picture near the start and leaves the text", () => {
    const r = prepare("Hello ![[one.jpg|A cup]] and ![[two.png]]");
    expect(r.hero).toEqual({ path: "one.jpg", alt: "A cup" });
    expect(r.body).not.toContain("one.jpg");
    expect(r.body).toContain('data-vault-src="two.png"');
  });
  test("a size is not a caption", () => {
    expect(prepare("![[one.jpg|300]]").hero).toEqual({ path: "one.jpg", alt: "" });
    expect(prepare("![[one.jpg|300x200]]").hero).toEqual({ path: "one.jpg", alt: "" });
  });
  test("a picture far down stays in its place", () => {
    const r = prepare(`${"word ".repeat(200)}![[one.jpg|Late]]`);
    expect(r.hero).toBeUndefined();
    expect(r.body).toContain("<figcaption>Late</figcaption>");
  });
  test("Markdown pictures work with relative, encoded and web addresses", () => {
    expect(prepare("![Fog](../img/one.jpg)").hero).toEqual({ path: "one.jpg", alt: "Fog" });
    expect(prepare("![](img/with%20space.jpg)").hero?.path).toBe("with space.jpg");
    expect(prepare("![Sea](https://example.com/a.jpg)").hero).toEqual({
      path: "https://example.com/a.jpg",
      alt: "Sea",
    });
  });
  test("a missing picture disappears quietly", () => {
    const r = prepare("Before ![[lost.jpg]] after");
    expect(r.hero).toBeUndefined();
    expect(r.body).toBe("Before  after");
  });
});

describe("links in text", () => {
  test("show the note's name without its folder and type", () => {
    expect(prepare("[[F/Tea (idea)]]").body).toBe(
      '<a class="wl" data-note="F/Tea (idea).md">Tea</a>',
    );
    expect(prepare("![[Tea (idea)#Part]]").body).toBe(
      '<a class="embed-card" data-note="F/Tea (idea).md">Tea</a>',
    );
  });
  test("keep a label as written", () => {
    expect(prepare("[[Tea (idea)|my (idea)]]").body).toContain(">my (idea)</a>");
  });
  test("to missing notes are marked", () => {
    expect(prepare("[[Lost (idea)]]").body).toBe('<span class="wl-missing">Lost</span>');
  });
  test("cannot carry markup", () => {
    expect(prepare("[[<img src=x>]]").body).toBe(
      '<span class="wl-missing">&lt;img src=x&gt;</span>',
    );
  });
});

describe("text", () => {
  test("comments and query blocks are removed", () => {
    expect(prepare("A%% hidden\nnote %%B").body).toBe("AB");
    expect(prepare("A\n```dataview\nLIST\n```\nB").body).toBe("A\n\nB");
  });
  test("highlights are marked", () => {
    expect(prepare("==bright==").body).toBe("<mark>bright</mark>");
  });
  test("words are counted without markup and pictures", () => {
    expect(prepare("## One two\n\n- **three** [[Tea (idea)]]\n\n![[one.jpg]]").words).toBe(4);
  });
});
