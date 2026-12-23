import { describe, expect, test } from "bun:test";
import { fitPicture } from "./opening";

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
