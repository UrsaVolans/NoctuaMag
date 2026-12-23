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

describe("Markdown links to notes", () => {
  const tea = (label: string) => `<a class="wl" data-note="F/Tea (idea).md">${label}</a>`;
  test("open the note by name, folder, encoded name and section", () => {
    expect(prepare("[a](Tea%20(idea).md)").body).toBe(tea("a"));
    expect(prepare("[a](../F/Tea%20%28idea%29.md)").body).toBe(tea("a"));
    expect(prepare("[a](F/Tea%20(idea).md#A%20part)").body).toBe(tea("a"));
    expect(prepare('[a](Tea%20(idea).md "Title"), [**b**](Tea%20(idea).md)').body).toBe(
      `${tea("a")}, ${tea("**b**")}`,
    );
  });
  test("without a label show the note's name", () => {
    expect(prepare("[](Tea%20(idea).md)").body).toBe(tea("Tea"));
  });
  test("to missing notes are marked", () => {
    expect(prepare("[old](Lost.md)").body).toBe('<span class="wl-missing">old</span>');
  });
  test("web addresses and code stay as written", () => {
    for (const text of [
      "[x](https://example.com/Tea%20(idea).md)",
      "[x](//example.com/a.md)",
      "`[x](Lost.md)`",
      "[x](#part)",
    ])
      expect(prepare(text).body).toBe(text);
  });
});

describe("unusual links", () => {
  test("a bare percent sign in an address does no harm", () => {
    expect(prepare("Text ![](100%.jpg)").body).toBe("Text ");
    expect(prepare("[x](100%.md)").body).toBe('<span class="wl-missing">x</span>');
  });
  test("a labelled link in a table finds its note", () => {
    expect(prepare("| [[Tea (idea)\\|cup]] |").body).toBe(
      '| <a class="wl" data-note="F/Tea (idea).md">cup</a> |',
    );
    expect(prepare("| ![[one.jpg\\|300]] |").hero).toEqual({ path: "one.jpg", alt: "" });
  });
});

describe("code", () => {
  const same = (text: string) => expect(prepare(text).body).toBe(text);
  test("inline code stays as written", () => {
    same("Write `[[Tea (idea)]]` or ``==a ` b==`` here");
    same("`%% not a comment %%`");
  });
  test("fenced code stays as written", () => {
    same("```md\n[[Tea (idea)]]\n==x== ![[one.jpg]]\n```\nafter");
    same("~~~\n[[Tea (idea)]]\n~~~");
    same("> ```\n> [[Tea (idea)]]\n> ```");
    same("1. ```\n   [[Tea (idea)]]\n   ```");
    same("Not closed\n```\n[[Tea (idea)]]");
  });
  test("text around code is still converted", () => {
    const { body } = prepare("`a` [[Tea (idea)]] ==b== `$1 $&`\n```\n[[x]]\n```\n==c==");
    expect(body).toBe(
      '`a` <a class="wl" data-note="F/Tea (idea).md">Tea</a> <mark>b</mark> `$1 $&`\n```\n[[x]]\n```\n<mark>c</mark>',
    );
  });
  test("a lone backtick changes nothing", () => {
    expect(prepare("5` and [[Tea (idea)]]").body).toContain(">Tea</a>");
  });
  test("code inside a comment is hidden with it", () => {
    expect(prepare("A%% `x` it`s %%B `c`").body).toBe("AB `c`");
  });
  test("a picture after long code is not a lead picture", () => {
    expect(prepare(`\`\`\`\n${"x\n".repeat(400)}\`\`\`\n![[one.jpg]]`).hero).toBeUndefined();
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
