import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type Issue, dateKey, folderIssue } from "~/lib/issue";
import { type Layout, VISIBLE_SHARE, chooseLayout, compositionOf, fitPicture } from "~/lib/opening";
import { type Article, renderNote } from "~/lib/render";
import {
  type Note,
  type Vault,
  filesFromHandle,
  filesFromList,
  indexVault,
  rubricOf,
  scanInBackground,
  scanNote,
  splitTitle,
} from "~/lib/vault";
import { type FarStar, type Star, Constellation } from "./Constellation";
import { InkTitle } from "./InkTitle";
import { LivingPhoto } from "./LivingPhoto";
import { PaperSwitch } from "./PaperSwitch";

type Mode = "pages";

const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* Storage may be unavailable */
    }
  },
};

const fmtDate = (n: Note) => {
  const d = n.created ? new Date(n.created) : n.mtime ? new Date(n.mtime) : null;
  return d && !Number.isNaN(+d)
    ? d.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })
    : "";
};

export function App() {
  const [vault, setVault] = useState<Vault | null>(null);
  const [visit, setVisit] = useState(0); // Grows with each opened vault
  const vaultRef = useRef<Vault | null>(null);
  useEffect(() => {
    vaultRef.current = vault;
  }, [vault]);
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const [error, setError] = useState("");
  const [issue, setIssue] = useState<Issue | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [tocOpen, setTocOpen] = useState(true);
  const mode: Mode = "pages";
  const [sort, setSort] = useState<"date" | "abc">(() =>
    store.get("noctua.sort") === "abc" ? "abc" : "date",
  );
  const fileInput = useRef<HTMLInputElement>(null);
  const [scan, setScan] = useState<[number, number] | null>(null);
  const prio = useRef<string[]>([]);
  const stopScan = useRef({ stopped: false });
  useEffect(() => {
    prio.current = [...(current ? [current] : []), ...(issue?.order ?? [])];
  }, [current, issue]);
  const scanDone = !!scan && scan[0] >= scan[1];
  useEffect(() => {
    if (scanDone && vault && issue?.folder !== undefined)
      setIssue(folderIssue(vault, issue.folder, sort));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanDone]);

  const load = async (
    name: string,
    getFiles: () => Promise<ReturnType<typeof filesFromList>["files"]>,
  ) => {
    setError("");
    setProgress([0, 0]);
    try {
      const files = await getFiles();
      const v = indexVault(name, files);
      setVault(v);
      setVisit((n) => n + 1);
      setCurrent(null);
      setScan(null);
      // Leave the address of a note from the previous vault
      if (location.hash) history.replaceState(null, "", location.pathname);
      setIssue(folderIssue(v, "", sort));
      setTocOpen(true);
      stopScan.current.stopped = true;
      const sig = { stopped: false };
      stopScan.current = sig;
      let last = 0;
      void scanInBackground(
        v,
        () => prio.current,
        (d, t) => {
          if (sig.stopped) return;
          const now = performance.now();
          if (d === t || now - last > 400) {
            last = now;
            setScan([d, t]);
          }
        },
        sig,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setProgress(null);
    }
  };

  const openFolder = async () => {
    const picker = (
      window as unknown as { showDirectoryPicker?: (o: object) => Promise<{ name: string }> }
    ).showDirectoryPicker;
    if (!picker) {
      fileInput.current?.click();
      return;
    }
    try {
      const dir = await picker({ mode: "read", id: "noctua-vault" });
      await load(dir.name, () => filesFromHandle(dir as Parameters<typeof filesFromHandle>[0]));
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    }
  };

  const go = useCallback((path: string, push = true) => {
    setCurrent(path);
    setTocOpen(false);
    if (push) history.pushState({ path }, "", `#${encodeURIComponent(path)}`);
  }, []);

  // Return to the open note, or start with the first one. When the open folder
  // holds only subfolders, start with the newest note of the whole vault.
  const read = () => {
    if (!vault) return;
    if (current) {
      setTocOpen(false);
      return;
    }
    const first = issue?.order[0];
    if (first) {
      go(first);
      return;
    }
    const newest = [...vault.notes.values()].sort((a, b) => dateKey(b) - dateKey(a))[0];
    if (!newest) return;
    setIssue(folderIssue(vault, newest.folder, sort));
    go(newest.path);
  };

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const path = (e.state as { path?: string } | null)?.path;
      // Older history entries may belong to a vault that is no longer open
      if (path && vaultRef.current?.notes.has(path)) {
        setCurrent(path);
        setTocOpen(false);
      } else setTocOpen(true);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const folderInput = (
    <input
      ref={fileInput}
      type="file"
      hidden
      {...{ webkitdirectory: "" }}
      multiple
      onChange={(e) => {
        const input = e.currentTarget;
        if (!input.files?.length) return;
        const { name, files } = filesFromList(input.files);
        input.value = ""; // The same folder can be chosen again
        void load(name, async () => files);
      }}
    />
  );

  if (!vault) {
    return (
      <main className="welcome">
        <PaperSwitch />
        <p className="kicker">A little magic for your notes</p>
        <InkTitle className="masthead">Noctua</InkTitle>
        <p className="lead">Read your everyday notes as a magazine.</p>
        <button type="button" className="big" onClick={openFolder} disabled={!!progress}>
          Open vault
        </button>
        {folderInput}
        {progress && (
          <p className="note">
            Reading vault… {progress[1] ? `${progress[0]} of ${progress[1]}` : ""}
          </p>
        )}
        {error && <p className="error">Could not open the vault: {error}</p>}
        <p className="fine">
          If your browser asks “Upload files to this site?”, it is asking permission to read the
          folder. Your files stay on your device. Chrome may describe this as permission to view
          files.
        </p>
        <p className="fine">
          The browser reads your notes locally and does not upload or save them. Access is
          read-only.
        </p>
      </main>
    );
  }

  return (
    <div className={`app mode-${mode}`}>
      {folderInput}
      <header className="topbar">
        <button type="button" className="masthead-sm" onClick={() => setTocOpen(true)}>
          Noctua
        </button>
        <span className="issue-name">{issue?.title}</span>
        {scan && scan[0] < scan[1] && (
          <span
            className="scan"
            title="You can read while note links are indexed in the background"
          >
            ✦ Indexing links · {scan[0]} / {scan[1]}
          </span>
        )}
        <span className="spacer" />
        <PaperSwitch />
        <button
          type="button"
          disabled={vault.notes.size === 0}
          onClick={tocOpen || !current ? read : () => setTocOpen(true)}
        >
          {tocOpen || !current ? "Read" : "Contents"}
        </button>
      </header>
      {tocOpen || !current ? (
        <Toc
          key={visit}
          vault={vault}
          opening={!!progress}
          error={error}
          onOpenVault={openFolder}
          issue={issue!}
          sort={sort}
          onSort={(s) => {
            setSort(s);
            store.set("noctua.sort", s);
            if (issue?.folder !== undefined) setIssue(folderIssue(vault, issue.folder, s));
          }}
          onFolder={(f) => setIssue(folderIssue(vault, f, sort))}
          onOpen={(p, fromSearch) => {
            if (fromSearch) setIssue(folderIssue(vault, vault.notes.get(p)!.folder, sort));
            go(p);
          }}
        />
      ) : (
        <Reader
          key={current}
          vault={vault}
          path={current}
          issue={issue!}
          mode={mode}
          scanned={scan?.[0] ?? 0}
          onGo={go}
          onIssue={(i) => setIssue(i)}
        />
      )}
    </div>
  );
}

function Toc({
  vault,
  opening,
  error,
  onOpenVault,
  issue,
  sort,
  onSort,
  onFolder,
  onOpen,
}: {
  vault: Vault;
  opening: boolean;
  error: string;
  onOpenVault: () => void;
  issue: Issue;
  sort: "date" | "abc";
  onSort: (s: "date" | "abc") => void;
  onFolder: (f: string) => void;
  onOpen: (p: string, fromSearch?: boolean) => void;
}) {
  const [q, setQ] = useState("");
  const folders = useMemo(() => {
    const set = new Set<string>();
    for (const n of vault.notes.values()) {
      let f = n.folder;
      while (f) {
        set.add(f);
        f = f.includes("/") ? f.slice(0, f.lastIndexOf("/")) : "";
      }
    }
    return [...set];
  }, [vault]);
  const here = issue.folder;
  const children =
    here === undefined
      ? []
      : folders
          .filter((f) =>
            here
              ? f.startsWith(`${here}/`) && !f.slice(here.length + 1).includes("/")
              : !f.includes("/"),
          )
          .sort((a, b) => a.localeCompare(b, "en"));
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    return [...vault.notes.values()]
      .filter(
        (n) =>
          n.title.toLowerCase().includes(s) || n.aliases.some((a) => a.toLowerCase().includes(s)),
      )
      .slice(0, 40);
  }, [q, vault]);
  const crumbs = here ? here.split("/") : [];
  return (
    <main className="toc">
      <div className="toc-head">
        <p className="kicker">Contents</p>
        <h1 className="toc-title">{issue.title}</h1>
        <button type="button" className="other-vault" onClick={onOpenVault} disabled={opening}>
          {opening ? "Reading vault…" : "Open another vault"}
        </button>
        {error && <p className="error">Could not open the vault: {error}</p>}
        {here !== undefined && (
          <nav className="crumbs" aria-label="Folders">
            <button type="button" onClick={() => onFolder("")}>
              {vault.name}
            </button>
            {crumbs.map((c, i) => (
              <span key={c + i}>
                {" / "}
                <button type="button" onClick={() => onFolder(crumbs.slice(0, i + 1).join("/"))}>
                  {c}
                </button>
              </span>
            ))}
          </nav>
        )}
        <input
          className="search"
          type="search"
          placeholder="Find a note"
          value={q}
          onChange={(e) => setQ(e.currentTarget.value)}
        />
      </div>
      {results.length > 0 ? (
        <ol className="toc-list">
          {results.map((n) => (
            <TocItem key={n.path} n={n} onOpen={() => onOpen(n.path, true)} />
          ))}
        </ol>
      ) : (
        <>
          {children.length > 0 && (
            <div className="folders">
              {children.map((f) => (
                <button type="button" key={f} onClick={() => onFolder(f)}>
                  {f.split("/").pop()}
                </button>
              ))}
            </div>
          )}
          {here !== undefined && (
            <div className="sorter" role="group" aria-label="Sort order">
              <button type="button" aria-pressed={sort === "date"} onClick={() => onSort("date")}>
                Newest first
              </button>
              <button type="button" aria-pressed={sort === "abc"} onClick={() => onSort("abc")}>
                Alphabetical
              </button>
            </div>
          )}
          <ol className="toc-list">
            {issue.order.map((p, i) => {
              const n = vault.notes.get(p);
              return n ? <TocItem key={p} n={n} num={i + 1} onOpen={() => onOpen(p)} /> : null;
            })}
          </ol>
          {issue.order.length === 0 && (
            <p className="note">
              {vault.notes.size === 0
                ? "No notes were found here. Noctua reads Markdown files (.md). Try opening another vault."
                : "This folder has no notes. Check the folders above."}
            </p>
          )}
        </>
      )}
    </main>
  );
}

function TocItem({ n, num, onOpen }: { n: Note; num?: number; onOpen: () => void }) {
  const { title, kind } = splitTitle(n.title);
  return (
    <li>
      <button type="button" onClick={onOpen}>
        {num !== undefined && <span className="num">{String(num).padStart(2, "0")}</span>}
        <span className="toc-kicker">{[rubricOf(n.path), kind].filter(Boolean).join(" · ")}</span>
        <span className="toc-name">{title}</span>
        <span className="toc-date">{fmtDate(n)}</span>
      </button>
    </li>
  );
}

function useObjectUrls() {
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  return (blob: Blob) => {
    const u = URL.createObjectURL(blob);
    urls.current.push(u);
    return u;
  };
}

// The width of a picture divided by its height, or nothing when it cannot be shown.
function pictureRatio(src: string): Promise<number | undefined> {
  return new Promise((done) => {
    const img = new Image();
    img.onload = () => done(img.naturalWidth / img.naturalHeight || 1.5);
    img.onerror = () => done(undefined);
    setTimeout(() => done(1.5), 3000); // A slow picture does not hold up the text
    img.src = src;
  });
}

function Reader({
  vault,
  path,
  issue,
  mode,
  scanned,
  onGo,
  onIssue,
}: {
  vault: Vault;
  path: string;
  issue: Issue;
  mode: Mode;
  scanned: number;
  onGo: (p: string) => void;
  onIssue: (i: Issue) => void;
}) {
  const note = vault.notes.get(path);
  const [art, setArt] = useState<Article | null>(null);
  const [picture, setPicture] = useState<{ src: string; ratio: number } | null>(null);
  const [err, setErr] = useState("");
  const toUrl = useObjectUrls();
  const bodyRef = useRef<HTMLDivElement>(null);
  // Kept while the note is open, even when indexing changes the order of the issue
  const [composition] = useState(() => compositionOf(issue.order.indexOf(path)));

  useEffect(() => {
    let alive = true;
    (async () => {
      const f = vault.byPath?.get(path);
      if (!f) {
        setErr("Note not found");
        return;
      }
      const text = await (await f.file()).text();
      await scanNote(vault, path);
      const n0 = vault.notes.get(path);
      if (n0) await Promise.all(n0.links.slice(0, 10).map((l) => scanNote(vault, l)));
      if (!alive) return;
      const a = renderNote(text, vault);
      if (a.hero) {
        const local = vault.files.get(a.hero.path.normalize("NFC").toLowerCase());
        const src = /^https:/.test(a.hero.path) ? a.hero.path : local && toUrl(await local.file());
        const ratio = src && (await pictureRatio(src));
        if (!alive) return;
        if (src && ratio) setPicture({ src, ratio });
      }
      setArt(a);
    })().catch((e) => setErr(String(e)));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, vault]);

  useEffect(() => {
    const root = bodyRef.current;
    if (!root || !art) return;
    for (const img of Array.from(root.querySelectorAll<HTMLImageElement>("img[data-vault-src]"))) {
      const f = vault.files.get((img.dataset.vaultSrc ?? "").normalize("NFC").toLowerCase());
      if (f) void f.file().then((file) => (img.src = toUrl(file)));
    }
    if (art.pull) {
      const ps = root.querySelectorAll(":scope > p");
      const at = ps[Math.min(3, ps.length - 1)];
      if (at && !root.querySelector(".pull")) {
        const bq = document.createElement("blockquote");
        bq.className = "pull";
        bq.textContent = art.pull;
        at.after(bq);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [art, mode]);

  const onClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>("[data-note]");
    if (a?.dataset.note) {
      e.preventDefault();
      onGo(a.dataset.note);
    }
  };

  if (!note) return <p className="note">Note not found.</p>;
  if (err) return <p className="error">{err}</p>;
  if (!art) return <p className="note loading">Loading note…</p>;

  const { title, kind } = splitTitle(note.title);
  const idx = issue.order.indexOf(path);
  const prev = idx > 0 ? issue.order[idx - 1] : undefined;
  const next = idx >= 0 && idx < issue.order.length - 1 ? issue.order[idx + 1] : undefined;
  const layout = chooseLayout({ ...art.shape, words: art.words, picture: !!picture });
  const size =
    art.words < 120
      ? layout === "dossier" && !picture
        ? "brief"
        : "short"
      : art.words < 900
        ? "medium"
        : "long";
  const back = vault.backlinks.get(path) ?? new Set<string>();
  const ids = [...new Set([...note.links, ...back])].slice(0, 10);
  const stars: Star[] = ids.map((id) => ({
    id,
    label: splitTitle(vault.notes.get(id)?.title ?? id).title,
    kind: note.links.includes(id) ? (back.has(id) ? "both" : "out") : "in",
  }));
  const seen = new Set<string>([path, ...ids]);
  const far: FarStar[] = [];
  for (const id of ids) {
    const n2 = vault.notes.get(id);
    if (!n2) continue;
    const around = [...n2.links, ...(vault.backlinks.get(id) ?? [])];
    let k = 0;
    for (const x of around) {
      if (k >= 2 || far.length >= 16) break;
      if (seen.has(x) || !vault.notes.has(x)) continue;
      seen.add(x);
      far.push({ id: x, parent: id, label: splitTitle(vault.notes.get(x)!.title).title });
      k++;
    }
  }
  const asIssue =
    note.order.length >= 4
      ? () => onIssue({ title: splitTitle(note.title).title, order: note.order })
      : undefined;

  const folio = (
    <p className="folio">
      <span>Noctua</span>
      <span>{[rubricOf(path), kind].filter(Boolean).join(" · ")}</span>
      <span>{fmtDate(note)}</span>
    </p>
  );
  // The large headline of an opening page is sized so that its longest word fits.
  const longestWord = Math.max(...title.split(/[\s-]+/).map((w) => w.length));
  const head = (onCover = false) => (
    <header className="art-head" style={{ "--longest": longestWord } as React.CSSProperties}>
      {!onCover && folio}
      <p className="kicker">{[rubricOf(path), kind].filter(Boolean).join(" · ")}</p>
      <InkTitle className="headline" once>
        {title}
      </InkTitle>
      {art.lead && <p className="lead">{art.lead}</p>}
      <p className="byline">
        {[
          fmtDate(note),
          `${Math.max(1, Math.round(art.words / 180))} min read`,
          ...art.tags.slice(0, 3).map((t) => `#${t}`),
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {asIssue && (
        <button type="button" className="as-issue" onClick={asIssue}>
          Read as an issue · {note.order.length}
        </button>
      )}
      {onCover && art.hero?.alt && <p className="cover-caption">{art.hero.alt}</p>}
    </header>
  );
  const hero = (onCover = false) =>
    art.hero && picture ? (
      <LivingPhoto src={picture.src} alt={art.hero.alt} ratio="16 / 9" caption={!onCover} />
    ) : null;
  const body = (
    <div
      ref={bodyRef}
      className="body"
      // The fewer words a thought has, the larger it is
      style={
        { "--thought": Math.min(1, Math.sqrt(14 / Math.max(1, art.words))) } as React.CSSProperties
      }
      onClick={onClick}
      dangerouslySetInnerHTML={{ __html: art.html }}
    />
  );
  const footer = (
    <footer className="art-foot">
      {stars.length > 0 && (
        <section className="links">
          <p className="kicker">
            Links
            {scanned < vault.notes.size && <span className="scan-hint"> · Indexing links</span>}
          </p>
          <Constellation center={path} stars={stars} far={far} onPick={onGo} />
        </section>
      )}
      <nav className="prevnext">
        {prev ? (
          <button type="button" onClick={() => onGo(prev)}>
            ← {splitTitle(vault.notes.get(prev)!.title).title}
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button type="button" onClick={() => onGo(next)}>
            {splitTitle(vault.notes.get(next)!.title).title} →
          </button>
        )}
      </nav>
    </footer>
  );

  // A short note is one flow: the picture, then the headline and text. Text that
  // does not fit continues on the next page. A longer note with a picture has a cover.
  return (
    <Pager
      size={size}
      layout={layout}
      composition={composition}
      cover={
        picture && size !== "short" ? (
          <>
            {hero(true)}
            {head(true)}
          </>
        ) : null
      }
      ratio={picture?.ratio}
      flow={(whole) => (
        <>
          {whole && hero()}
          {whole && head()}
          {body}
        </>
      )}
      end={footer}
      onPrev={prev ? () => onGo(prev) : undefined}
      onNext={next ? () => onGo(next) : undefined}
    />
  );
}

function Pager({
  size,
  layout,
  composition,
  cover: wantedCover,
  ratio,
  flow: flowOf,
  end,
  onPrev,
  onNext,
}: {
  size: string;
  layout: Layout;
  composition: 0 | 1;
  cover: React.ReactNode;
  ratio?: number;
  // The whole note, or only its text when the cover shows the rest
  flow: (whole: boolean) => React.ReactNode;
  end: React.ReactNode;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const flowRef = useRef<HTMLElement>(null);
  const [dim, setDim] = useState({ w: 0, h: 0 });
  const [bodyPages, setBodyPages] = useState(1);
  const [page, setPage] = useState(0);
  const [turning, setTurning] = useState<"next" | "prev" | null>(null);
  // The page size on which the opening page did not fit
  const [tooSmall, setTooSmall] = useState("");
  const coverRef = useRef<HTMLElement>(null);
  const fits = tooSmall !== `${dim.w}x${dim.h}`;
  const cover = fits ? wantedCover : null;
  const flow = flowOf(!cover);
  const fit = fitPicture(ratio ?? 1.5, dim.w || 1, dim.h || 1);
  const gap = 40;
  const most = size === "short" || size === "brief" ? 2 : 3;
  const twoFrom = size === "short" ? 900 : 680;
  const columns = most === 3 && dim.w >= 1100 ? 3 : dim.w >= twoFrom ? 2 : 1;
  // A design for the first page of the flow; a cover already has its own.
  const opening =
    cover || !fits || ratio
      ? undefined
      : layout === "thought"
        ? "thought"
        : columns > 1 && (layout === "asymmetry" || layout === "dossier")
          ? "headline"
          : undefined;
  const cols = opening === "thought" ? 1 : columns;
  const colW = (dim.w + gap) / cols - gap;

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setDim({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // On a low page the headline may leave no room for the picture, or a thought may
  // be too long. The note then opens as one classic flow, where everything continues
  // on the next page.
  useLayoutEffect(() => {
    if (!dim.h) return;
    let room = dim.h;
    let el = flowRef.current;
    if (cover) {
      el = coverRef.current?.querySelector<HTMLElement>(".art-head") ?? null;
      if (fit === "wide") room *= 0.7;
    } else if (opening === "headline") {
      el = el?.querySelector<HTMLElement>(".art-head") ?? null;
    } else if (opening !== "thought") return;
    else if (el) el.style.width = `${dim.w}px`;
    if (el && el.scrollHeight > room + 1) setTooSmall(`${dim.w}x${dim.h}`);
  });
  // Measure again when the fonts are ready
  const [, setFontsReady] = useState(false);
  useEffect(() => void document.fonts.ready.then(() => setFontsReady(true)), []);

  useEffect(() => {
    const el = flowRef.current;
    if (!el || !dim.w || !flow) return;
    const measure = () => {
      el.style.width = `${dim.w}px`;
      const pages = Math.max(1, Math.ceil((el.scrollWidth + gap) / (dim.w + gap) - 0.01));
      setBodyPages(pages);
      el.style.width = `${pages * (dim.w + gap) - gap}px`;
    };
    measure();
    const imgs = Array.from(el.querySelectorAll("img"));
    imgs.forEach((i) => i.addEventListener("load", measure));
    const t = setTimeout(measure, 400);
    return () => {
      clearTimeout(t);
      imgs.forEach((i) => i.removeEventListener("load", measure));
    };
  }, [dim.w, dim.h, flow, cols, opening]);

  const total = (cover ? 1 : 0) + (flow ? bodyPages : 0) + 1;
  const step = useCallback(
    (d: number) => {
      setPage((p) => {
        const n = p + d;
        if (n < 0) {
          onPrev?.();
          return p;
        }
        if (n >= total) {
          onNext?.();
          return p;
        }
        return n;
      });
    },
    [total, onPrev, onNext],
  );
  const busy = useRef(false);
  const turn = useCallback(
    (d: number) => {
      if (busy.current) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        step(d);
        return;
      }
      busy.current = true;
      setTurning(d > 0 ? "next" : "prev");
      setTimeout(() => step(d), 120);
      setTimeout(() => {
        setTurning(null);
        busy.current = false;
      }, 820);
    },
    [step],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") turn(1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") turn(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [turn]);

  const startX = useRef<number | null>(null);
  return (
    <div
      className={`pager size-${size}${turning ? ` turning-${turning}` : ""}`}
      onPointerDown={(e) => (startX.current = e.clientX)}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 50) turn(dx < 0 ? 1 : -1);
      }}
    >
      <div className="viewport" ref={box}>
        <div className="track" style={{ transform: `translateX(${-page * (dim.w + gap)}px)`, gap }}>
          {cover && (
            <section
              ref={coverRef}
              className="page cover"
              data-fit={fit}
              data-composition={composition}
              style={
                {
                  width: dim.w,
                  height: dim.h,
                  "--tallest": `${dim.w / (ratio ?? 1.5) / VISIBLE_SHARE}px`,
                  "--widest": `${dim.h * (ratio ?? 1.5)}px`,
                } as React.CSSProperties
              }
            >
              {cover}
            </section>
          )}
          {flow && (
            <section
              ref={flowRef}
              className={`page flow cols-${cols}`}
              data-opening={opening}
              data-composition={composition}
              data-cards={layout === "dossier" || undefined}
              style={
                {
                  height: dim.h,
                  "--colw": `${colW}px`,
                  "--gap": `${gap}px`,
                  "--pageh": `${dim.h}px`,
                } as React.CSSProperties
              }
            >
              {flow}
            </section>
          )}
          <section className="page end" style={{ width: dim.w, height: dim.h }}>
            {end}
          </section>
        </div>
      </div>
      <div className="sweep" aria-hidden="true" />
      <div className="pageno">
        <button type="button" aria-label="Previous" onClick={() => turn(-1)}>
          ‹
        </button>
        <span>
          {page + 1} / {total}
        </span>
        <button type="button" aria-label="Next" onClick={() => turn(1)}>
          ›
        </button>
      </div>
    </div>
  );
}
