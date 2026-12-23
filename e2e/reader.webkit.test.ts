// The path of a reader: open the practice vault, find a note, read it to the end,
// follow a star. Every word must become visible at each screen size.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { join } from "node:path";
import { type Browser, type Page, webkit } from "playwright";
import { VAULT_DIR } from "../fixtures/practice-vault";

const origin = process.env.E2E_URL;
if (!origin) throw new Error("Run the screen tests with: bun run test:e2e");

const SCREENS = [
  { name: "phone", width: 390, height: 844 },
  { name: "phone held sideways", width: 844, height: 390 },
  { name: "tablet", width: 820, height: 1180 },
  { name: "computer", width: 1440, height: 900 },
];
const TITLES = [...new Bun.Glob("**/*.md").scanSync(VAULT_DIR)]
  .map((path) => path.split("/").pop()!.replace(/\.md$/, "").normalize("NFC"))
  .sort();

let browser: Browser;
beforeAll(async () => {
  browser = await webkit.launch();
});
afterAll(() => browser?.close());

async function openVault(screen: { width: number; height: number }) {
  const context = await browser.newContext({
    viewport: { width: screen.width, height: screen.height },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(origin!, { waitUntil: "networkidle" });
  await page.setInputFiles("input[type=file]", VAULT_DIR);
  await page.waitForSelector(".toc");
  return { page, errors, close: () => context.close() };
}

async function openNote(page: Page, title: string) {
  if (!(await page.locator(".search").count())) await page.locator(".masthead-sm").click();
  await page.fill(".search", title);
  // Search results have no numbers; the plain contents do.
  await page.waitForFunction(() => !document.querySelector(".toc-list .num"));
  await page.locator(".toc-list button").first().click();
  await page.waitForSelector(".pageno");
  // The reader measures its columns again 400 ms after opening.
  await page.waitForTimeout(500);
}

const position = async (page: Page) => {
  const [now, total] = (await page.locator(".pageno span").innerText()).split("/").map(Number);
  return { now, total };
};

async function nextPage(page: Page) {
  const { now } = await position(page);
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(
    (n) => Number(document.querySelector(".pageno span")?.textContent?.split("/")[0]) === n,
    now + 1,
  );
}

// Words of the article, numbered in order, with those fully visible on this page
// and those drawn over a picture without a shade behind them.
const lookAtPage = (page: Page) =>
  page.evaluate(() => {
    const view = document.querySelector(".viewport")!.getBoundingClientRect();
    const pictures = [...document.querySelectorAll(".living canvas, .living img")].map((el) =>
      el.getBoundingClientRect(),
    );
    const words: string[] = [];
    const visible: number[] = [];
    const covering: string[] = [];
    for (const root of document.querySelectorAll(".art-head, .body, .living figcaption")) {
      const shaded = !!root.closest('[data-fit="full"]') && root.matches(".art-head");
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const match of node.textContent!.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          const boxes = [...range.getClientRects()].filter((b) => b.width > 0);
          // Line boxes are taller than letters, so allow a quarter of their height.
          const inside = boxes.every(
            (b) =>
              b.left >= view.left - 2 &&
              b.right <= view.right + 2 &&
              b.top >= view.top - b.height / 4 &&
              b.bottom <= view.bottom + b.height / 4,
          );
          if (boxes.length && inside) visible.push(words.length);
          const covers = boxes.some((b) =>
            pictures.some(
              (p) =>
                b.left < p.right - 1 &&
                b.right > p.left + 1 &&
                b.top + 4 < p.bottom &&
                b.bottom - 4 > p.top,
            ),
          );
          if (covers && !shaded) covering.push(match[0]);
          words.push(match[0]);
        }
      }
    }
    return { words, visible, covering };
  });

test("a note with unusual links opens, and its code is shown as written", async () => {
  const { page, errors, close } = await openVault(SCREENS[3]);
  await openNote(page, "How we write things down");
  expect(await page.locator(".body code").allInnerTexts()).toEqual([
    "[[Tea at four]]",
    "[[Night garden]]\n==bright==\n",
  ]);
  expect(await page.locator(".body td .wl").allInnerTexts()).toEqual(["the keeper", "Tea at four"]);
  await page.locator(".body .wl", { hasText: "note about patience" }).click();
  await page.waitForFunction(() => document.querySelector(".headline")?.textContent === "Patience");
  expect(errors).toEqual([]);
  await close();
});

test("a long note opens with a large headline beside its text", async () => {
  for (const screen of [SCREENS[2], SCREENS[3]]) {
    const { page, errors, close } = await openVault(screen);
    for (const title of ["The lighthouse that kept a diary", "Библиотека на острове"]) {
      await openNote(page, title);
      const place = await page.evaluate(() => {
        const box = (selector: string) =>
          document.querySelector(selector)!.getBoundingClientRect().toJSON() as DOMRect;
        const headline = document.querySelector(".headline")!;
        return {
          head: box(".art-head"),
          text: box(".body > :first-child"),
          view: box(".viewport"),
          wide: headline.scrollWidth > headline.clientWidth + 1,
        };
      });
      expect(place.text.left).toBeGreaterThan(place.head.right);
      expect(place.text.right).toBeLessThanOrEqual(place.view.right + 1);
      expect(place.text.top - place.view.top).toBeLessThan(10);
      expect(place.wide).toBe(false);
    }

    // The callout and the links continue on later pages and still work.
    await openNote(page, "The lighthouse that kept a diary");
    expect(await page.locator(".body .callout-title").innerText()).toBe("In numbers");
    const { total } = await position(page);
    const link = page.locator(".body .wl", { hasText: "Ada Lindqvist" });
    const onScreen = () =>
      link.evaluate((el) => {
        const { left, right } = el.getBoundingClientRect();
        return left >= 0 && right <= innerWidth;
      });
    for (let i = 1; i < total && !(await onScreen()); i++) await nextPage(page);
    await link.click();
    await page.waitForFunction(
      () => document.querySelector(".headline")?.textContent === "Ada Lindqvist",
    );
    expect(errors).toEqual([]);
    await close();
  }
});

test("the opening page adapts to the shape of its picture", async () => {
  const expected = [
    ["The road in October", ["wide", null, "wide", "full"]],
    ["Night garden", ["full", "tall", "full", "tall"]],
  ] as const;
  for (const [i, screen] of SCREENS.entries()) {
    const { page, errors, close } = await openVault(screen);
    for (const [title, fits] of expected) {
      await openNote(page, title);
      const cover = page.locator(".page.cover");
      const fit = (await cover.count()) ? await cover.getAttribute("data-fit") : null;
      expect({ title, screen: screen.name, fit }).toEqual({
        title,
        screen: screen.name,
        fit: fits[i],
      });
    }
    expect(errors).toEqual([]);
    await close();
  }
});

test("a short thought fills the page, and neighbours are composed differently", async () => {
  const { page, errors, close } = await openVault(SCREENS[3]);
  await page.fill(".search", "On beginnings");
  await page.locator(".toc-list button").first().click();
  const flow = page.locator(".page.flow");
  const compositions: (string | null)[] = [];
  for (const title of ["On beginnings", "Unfinished things", "Silence"]) {
    await page.waitForFunction(
      (t) => document.querySelector(".headline")?.textContent === t,
      title,
    );
    expect(await flow.getAttribute("data-opening")).toBe("thought");
    const size = await page
      .locator(".body > :first-child")
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(size).toBeGreaterThan(40);
    compositions.push(await flow.getAttribute("data-composition"));
    await nextPage(page);
    await page.locator(".prevnext button").last().click();
  }
  expect(compositions[1]).not.toBe(compositions[0]!);
  expect(compositions[2]).toBe(compositions[0]!);
  expect(errors).toEqual([]);
  await close();
});

test("a list becomes numbered cards with its nested items, checkboxes and links", async () => {
  const { page, errors, close } = await openVault(SCREENS[0]);
  await openNote(page, "Winter garden");
  expect(await page.locator(".page.flow[data-cards]").count()).toBe(1);
  expect(await page.locator(".body > ul > li").count()).toBe(8);
  expect(await page.locator(".body li li").count()).toBe(2);
  expect(
    await page.locator(".body input").evaluateAll((all) => all.map((el) => el.matches(":checked"))),
  ).toEqual([true, false]);
  expect((await position(page)).total).toBe(3); // The list continues on the second page
  await page.locator(".body .wl", { hasText: "Tomas Vale" }).click();
  await page.waitForFunction(
    () => document.querySelector(".headline")?.textContent === "Tomas Vale",
  );
  expect(errors).toEqual([]);
  await close();
});

test("a tall headline on a low screen returns to the classic page", async () => {
  const { page, errors, close } = await openVault(SCREENS[1]);
  await openNote(page, "The lighthouse that kept a diary");
  expect(await page.locator("[data-opening]").count()).toBe(0);
  expect(await page.locator(".headline").isVisible()).toBe(true);
  expect(errors).toEqual([]);
  await close();
});

test("another vault opens on a clean contents page", async () => {
  const { page, errors, close } = await openVault(SCREENS[0]);
  await openNote(page, "Tea at four");
  await page.locator(".masthead-sm").click();
  await page.fill(".search", "lamp");

  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Open another vault" }).click();
  await (await chooser).setFiles(join(VAULT_DIR, "Letters"));
  await page.waitForFunction(() => document.querySelector(".toc-title")?.textContent === "Letters");
  expect(await page.inputValue(".search")).toBe("");
  expect(new URL(page.url()).hash).toBe("");
  expect(await page.locator(".toc-list li").count()).toBe(5);

  // Going back in the browser does not lead to a note of the previous vault.
  await page.getByRole("button", { name: "Read", exact: true }).click();
  await page.waitForSelector(".pageno");
  await page.goBack();
  await page.waitForSelector(".toc");
  await page.goBack();
  expect(await page.locator(".toc-title").innerText()).toBe("Letters");

  await page.setInputFiles("input[type=file]", join(VAULT_DIR, "Pictures"));
  await page.waitForSelector("text=No notes were found here");
  expect(await page.getByRole("button", { name: "Open another vault" }).isVisible()).toBe(true);
  expect(errors).toEqual([]);
  await close();
});

for (const screen of SCREENS) {
  describe(`${screen.name}, ${screen.width} px`, () => {
    test("a note is found, read to its last page, and a star opens another", async () => {
      const { page, errors, close } = await openVault(screen);
      await openNote(page, "Blank spaces on the map");
      expect(await page.locator(".headline").innerText()).toBe("Blank spaces on the map");
      const { total } = await position(page);
      for (let i = 1; i < total; i++) await nextPage(page);
      expect(await position(page)).toEqual({ now: total, total });

      const star = page.locator(".page.end .star", { hasText: "Ada Lindqvist" });
      await star.locator("text").click();
      await page.waitForFunction(
        () => document.querySelector(".headline")?.textContent === "Ada Lindqvist",
      );
      expect((await position(page)).now).toBe(1);
      expect(errors).toEqual([]);
      await close();
    });

    test("every word of every note can be read", async () => {
      const { page, errors, close } = await openVault(screen);
      const problems: string[] = [];
      for (const title of TITLES) {
        await openNote(page, title);
        const { total } = await position(page);
        const seen = new Set<number>();
        let words: string[] = [];
        for (let i = 1; i <= total; i++) {
          const look = await lookAtPage(page);
          words = look.words;
          look.visible.forEach((n) => seen.add(n));
          if (look.covering.length)
            problems.push(`${title}, page ${i}: text over the picture: ${look.covering.join(" ")}`);
          if (i < total) await nextPage(page);
        }
        if (!words.length) problems.push(`${title}: no text`);
        const hidden = words.filter((_, n) => !seen.has(n));
        if (hidden.length) problems.push(`${title}: never visible: ${hidden.join(" ")}`);
      }
      expect(problems).toEqual([]);
      expect(errors).toEqual([]);
      await close();
    });
  });
}
