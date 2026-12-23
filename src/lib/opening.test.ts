import { describe, expect, test } from "bun:test";
import { chooseLayout, compositionOf, fitPicture } from "./opening";

describe("a picture on the opening page", () => {
  test("fills a page of a similar shape", () => {
    expect(fitPicture(3 / 2, 1376, 770)).toBe("full");
    expect(fitPicture(2 / 3, 756, 1050)).toBe("full");
  });
  test("stands above the headline when it is much wider than the page", () => {
    expect(fitPicture(3 / 2, 358, 700)).toBe("wide");
  });
  test("stands beside the headline when it is much taller than the page", () => {
    expect(fitPicture(2 / 3, 1376, 770)).toBe("tall");
  });
});

describe("the design of a note", () => {
  const note = {
    words: 150,
    picture: false,
    plain: true,
    firstWords: 40,
    items: 0,
    itemWords: 0,
  };
  test("a short text with one main thought fills the page", () => {
    expect(chooseLayout({ ...note, words: 60, firstWords: 36 })).toBe("thought");
    expect(chooseLayout({ ...note, words: 61, firstWords: 61 })).toBe("classic");
    expect(chooseLayout({ ...note, words: 60, firstWords: 20 })).toBe("classic");
    expect(chooseLayout({ ...note, words: 20, firstWords: 20, plain: false })).toBe("classic");
    expect(chooseLayout({ ...note, words: 20, firstWords: 20, picture: true })).toBe("poster");
  });
  test("a note that is mostly a list becomes a dossier, also with a picture", () => {
    const list = { ...note, plain: false, words: 100, items: 4, itemWords: 60 };
    expect(chooseLayout(list)).toBe("dossier");
    expect(chooseLayout({ ...list, picture: true })).toBe("dossier");
    expect(chooseLayout({ ...list, items: 3 })).toBe("classic");
    expect(chooseLayout({ ...list, itemWords: 59 })).toBe("classic");
  });
  test("a picture comes before length", () => {
    expect(chooseLayout({ ...note, words: 900, picture: true })).toBe("poster");
  });
  test("a long text without a picture has a large headline", () => {
    expect(chooseLayout({ ...note, words: 300 })).toBe("asymmetry");
    expect(chooseLayout({ ...note, words: 299 })).toBe("classic");
  });
  test("neighbours use different compositions", () => {
    expect([-1, 0, 1, 2, 3].map(compositionOf)).toEqual([0, 0, 1, 0, 1]);
  });
});
