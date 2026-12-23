// Convert notes into articles: remove metadata and render wiki links and
// embeds as markup, with callouts as asides. Runs in the browser.
import { Marked } from "marked";
import DOMPurify from "dompurify";
import type { NoteShape } from "./opening";
import {
  NOTE_LINK,
  type Vault,
  decodeAddress,
  findFile,
  replaceCode,
  resolve,
  splitFrontmatter,
  splitLink,
  splitTitle,
} from "./vault";

export type Article = {
  html: string;
  lead?: string;
  hero?: { path: string; alt: string };
  words: number;
  shape: Omit<NoteShape, "words" | "picture">;
  tags: string[];
  pull?: string;
};

const IMG = /\.(png|jpe?g|gif|webp|avif|svg)$/i;
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

// Name a link after its note, without the folder or a type suffix such as "(idea)".
const linkLabel = (target: string) =>
  splitTitle(target.split("#")[0].split("/").pop()?.trim() ?? "").title || target;

const marked = new Marked({ gfm: true, breaks: true });

// Replace Obsidian syntax with markup and take out the lead picture.
// This part needs no browser, so unit tests cover it directly.
export function prepareBody(
  raw: string,
  vault: Vault,
): { body: string; hero?: Article["hero"]; words: number } {
  // Code is set aside while links are converted, so that it stays as written.
  // The stand-in keeps the length of the code, because the place of a picture matters.
  const code: string[] = [];
  const setAside = (s: string) => `\uE000${code.push(s) - 1}\uE001`.padEnd(s.length, "\uE001");
  const putBack = (s: string) => s.replace(/\uE000(\d+)\uE001+/g, (_m, i: string) => code[+i]);

  let body = raw
    .replace(/```(dataview|dataviewjs|base|query|tasks)[\s\S]*?```/g, "")
    .replace(/(^|\n)> ?```(dataview|dataviewjs|base|query)[\s\S]*?\n> ?```/g, "\n");
  body = replaceCode(body, setAside).replace(/==([^=\n]+)==/g, "<mark>$1</mark>");

  let hero: Article["hero"];
  body = body.replace(/!\[\[([^\]\n]+?)\]\]/g, (_m, inner: string, offset: number) => {
    const [target, alias] = splitLink(inner);
    if (IMG.test(target.split("#")[0])) {
      const f = findFile(vault, target);
      if (!f) return "";
      const alt = alias && !/^\d+(x\d+)?$/.test(alias) ? alias : "";
      if (!hero && offset < 600) {
        hero = { path: f.name, alt };
        return "";
      }
      return `<figure><img data-vault-src="${esc(f.name)}" alt="${esc(alt)}">${alt ? `<figcaption>${esc(alt)}</figcaption>` : ""}</figure>`;
    }
    const path = resolve(vault, target);
    const title = alias || linkLabel(target);
    return path
      ? `<a class="embed-card" data-note="${esc(path)}">${esc(title)}</a>`
      : `<span class="wl-missing">${esc(title)}</span>`;
  });
  body = body.replace(
    /!\[([^\]]*)\]\(([^)\s]+)\)/g,
    (m, alt: string, src: string, offset: number) => {
      if (/^https:\/\//.test(src)) {
        if (!hero && offset < 600) {
          hero = { path: src, alt };
          return "";
        }
        return m;
      }
      const f = findFile(vault, decodeAddress(src));
      if (!f) return "";
      if (!hero && offset < 600) {
        hero = { path: f.name, alt };
        return "";
      }
      return `<figure><img data-vault-src="${esc(f.name)}" alt="${esc(alt)}">${alt ? `<figcaption>${esc(alt)}</figcaption>` : ""}</figure>`;
    },
  );
  body = body.replace(/\[\[([^\]\n]+?)\]\]/g, (_m, inner: string) => {
    const [target, alias] = splitLink(inner);
    const path = resolve(vault, target);
    const label = alias || linkLabel(target);
    return path
      ? `<a class="wl" data-note="${esc(path)}">${esc(label)}</a>`
      : `<span class="wl-missing">${esc(label)}</span>`;
  });
  body = body.replace(NOTE_LINK, (_m, text: string, address: string) => {
    const target = decodeAddress(address);
    const path = resolve(vault, target);
    const label = text.trim() ? text : esc(linkLabel(target.replace(/\.md$/i, "")));
    return path
      ? `<a class="wl" data-note="${esc(path)}">${label}</a>`
      : `<span class="wl-missing">${label}</span>`;
  });

  body = putBack(body);
  if (hero) hero.alt = putBack(hero.alt);

  const plain = body.replace(/<[^>]+>/g, " ").replace(/[#>*_`\-\[\]()]/g, " ");
  const words = plain.split(/\s+/).filter(Boolean).length;
  return { body, hero, words };
}

export function renderNote(text: string, vault: Vault): Article {
  const { data, body: raw } = splitFrontmatter(text);
  const { body, hero, words } = prepareBody(raw, vault);

  const html = DOMPurify.sanitize(marked.parse(body, { async: false }) as string, {
    ADD_ATTR: ["data-note", "data-vault-src"],
  });
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const root = doc.body.firstElementChild as HTMLElement;

  for (const bq of Array.from(root.querySelectorAll("blockquote"))) {
    const first = bq.firstElementChild;
    const m = first && /^\s*\[!([\w-]+)\]([+-]?)\s*(.*)/.exec(first.innerHTML);
    if (!first || !m) continue;
    const aside = doc.createElement("aside");
    aside.className = `callout callout-${m[1].toLowerCase()}`;
    const rest = m[3].split(/<br\s*\/?>/i);
    const title = doc.createElement("p");
    title.className = "callout-title";
    title.innerHTML = (rest.shift() || m[1]).replace(/^#+\s*/, "");
    first.innerHTML = rest.join("<br>");
    if (!first.textContent?.trim()) first.remove();
    aside.append(title, ...Array.from(bq.childNodes));
    if (m[2] === "-") aside.classList.add("folded");
    bq.replaceWith(aside);
  }
  for (const a of Array.from(root.querySelectorAll("a[href]"))) {
    const href = a.getAttribute("href") || "";
    if (!/^https?:\/\//.test(href)) a.removeAttribute("href");
    else {
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    }
  }
  for (const h of Array.from(root.querySelectorAll("h1"))) {
    const h2 = doc.createElement("h2");
    h2.innerHTML = h.innerHTML;
    h.replaceWith(h2);
  }
  for (const p of Array.from(root.querySelectorAll("p"))) {
    if (!p.textContent?.trim() && !p.querySelector("img,a")) p.remove();
  }

  let lead = typeof data.description === "string" ? data.description : undefined;
  if (!lead) {
    const first = root.firstElementChild;
    if (first?.tagName === "P" && (first.textContent?.length ?? 0) < 360 && words > 120) {
      lead = first.textContent ?? undefined;
      first.remove();
    }
  }
  let pull: string | undefined;
  if (words > 500) {
    const cand = Array.from(root.querySelectorAll("mark, blockquote p, strong"))
      .map((e) => e.textContent?.trim() ?? "")
      .find((t) => t.length > 40 && t.length < 180);
    pull = cand;
  }
  const tags = Array.isArray(data.tags) ? data.tags.map(String) : [];
  return { html: root.innerHTML, lead, hero, words, shape: shapeOf(root), tags, pull };
}

function shapeOf(root: HTMLElement): Article["shape"] {
  const count = (el: Element) => el.textContent?.split(/\s+/).filter(Boolean).length ?? 0;
  const blocks = Array.from(root.children);
  const items = blocks
    .filter((el) => el.matches("ul, ol"))
    .flatMap((list) => Array.from(list.children));
  return {
    plain: blocks.every((el) => el.matches("p, blockquote")) && !root.querySelector("img"),
    firstWords: blocks[0] ? count(blocks[0]) : 0,
    items: items.length,
    itemWords: items.reduce((sum, item) => sum + count(item), 0),
  };
}
