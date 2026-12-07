import { LivingPhoto } from "./LivingPhoto";

// Шесть макетов полосы. Каждый получает одну и ту же «статью», но раскладывает
// её по-своему — чтобы при листании менялся темп, как в журнале.
export type Story = {
  kicker: string;
  title: string;
  date: string;
  lead?: string;
  html?: string;
  hero?: { src: string; alt: string; credit?: string };
  images?: { src: string; alt: string; caption?: string }[];
  quote?: string;
  items?: { title: string; text: string }[];
  margin?: string[];
};

export type LayoutName =
  | "poster"
  | "asym"
  | "thought"
  | "margins"
  | "photo"
  | "photoLead"
  | "photoStrip"
  | "photoPair"
  | "dossier";

const Folio = ({ s }: { s: Story }) => (
  <p className="folio">
    <span>Noctua</span>
    <span>{s.kicker}</span>
    <span>{s.date}</span>
  </p>
);

const Html = ({ html, className }: { html?: string; className?: string }) =>
  html ? (
    <div className={`body ${className ?? ""}`} dangerouslySetInnerHTML={{ __html: html }} />
  ) : null;

export function Poster({ s }: { s: Story }) {
  return (
    <article className="lay lay-poster">
      {s.hero && <LivingPhoto src={s.hero.src} alt={s.hero.alt} caption={false} />}
      <div className="poster-veil" />
      <header className="poster-head">
        <p className="kicker">{s.kicker}</p>
        <h1 className="headline">{s.title}</h1>
        {s.lead && <p className="lead">{s.lead}</p>}
        <p className="byline">
          {s.date}
          {s.hero?.credit ? ` · фото: ${s.hero.credit}` : ""}
        </p>
      </header>
    </article>
  );
}

export function Asym({ s }: { s: Story }) {
  return (
    <article className="lay lay-asym">
      <header className="asym-head">
        <Folio s={s} />
        <p className="kicker">{s.kicker}</p>
        <h1 className="headline">{s.title}</h1>
        {s.lead && <p className="lead">{s.lead}</p>}
      </header>
      <Html html={s.html} className="asym-cols" />
    </article>
  );
}

export function Thought({ s }: { s: Story }) {
  return (
    <article className="lay lay-thought">
      <Folio s={s} />
      <div className="thought-core">
        <p className="ornament" aria-hidden="true">
          ✦ ❦ ✦
        </p>
        <p className="kicker">{s.kicker}</p>
        <blockquote className="thought-text">{s.quote ?? s.lead}</blockquote>
        <p className="thought-title">— {s.title}</p>
        <p className="ornament" aria-hidden="true">
          ✦
        </p>
      </div>
    </article>
  );
}

export function Margins({ s }: { s: Story }) {
  return (
    <article className="lay lay-margins">
      <Folio s={s} />
      <div className="margins-grid">
        <div className="margins-main">
          <p className="kicker">{s.kicker}</p>
          <h1 className="headline">{s.title}</h1>
          {s.lead && <p className="lead">{s.lead}</p>}
          <Html html={s.html} />
        </div>
        <aside className="margins-side">
          {s.quote && <blockquote className="margin-quote">{s.quote}</blockquote>}
          {s.margin?.map((m) => (
            <p key={m} className="margin-note">
              <span aria-hidden="true">✦</span> {m}
            </p>
          ))}
        </aside>
      </div>
    </article>
  );
}

export function PhotoEssay({ s }: { s: Story }) {
  const [first, ...rest] = s.images ?? [];
  return (
    <article className="lay lay-photo">
      <Folio s={s} />
      <div className="photo-grid">
        <header className="photo-head">
          <p className="kicker">{s.kicker}</p>
          <h1 className="headline">{s.title}</h1>
          {s.lead && <p className="lead">{s.lead}</p>}
        </header>
        {first && (
          <figure className="ph ph-big">
            <LivingPhoto src={first.src} alt={first.alt} ratio="auto" caption={false} />
            {first.caption && <figcaption>{first.caption}</figcaption>}
          </figure>
        )}
        {rest.map((im, i) => (
          <figure key={im.src} className={`ph ph-${i}`}>
            <img src={im.src} alt={im.alt} />
            {im.caption && <figcaption>{im.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </article>
  );
}

// Фото-макеты по правилам фоторазворота: один главный кадр минимум в 2–2,5 раза
// крупнее остальных, общая линия взгляда, подписи одной ширины касаются снимков.
type Img = { src: string; alt: string; caption?: string };
const Cap = ({ n, im }: { n: number; im: Img }) =>
  im.caption ? (
    <figcaption>
      <b>{n}</b> {im.caption}
    </figcaption>
  ) : null;

export function PhotoLead({ s }: { s: Story }) {
  const [first, ...rest] = s.images ?? [];
  return (
    <article className="lay lay-plead">
      {first && (
        <figure className="plead-main">
          <LivingPhoto src={first.src} alt={first.alt} ratio="auto" caption={false} />
        </figure>
      )}
      <div className="plead-side">
        <p className="folio">
          <span>Noctua</span>
          <span>{s.date}</span>
        </p>
        <p className="kicker">{s.kicker}</p>
        <h1 className="headline">{s.title}</h1>
        {s.lead && <p className="lead">{s.lead}</p>}
        <div className="plead-thumbs">
          {rest.slice(0, 3).map((im, i) => (
            <figure key={im.src}>
              <img src={im.src} alt={im.alt} />
              <Cap n={i + 2} im={im} />
            </figure>
          ))}
        </div>
        {first?.caption && (
          <p className="plead-cap">
            <b>1</b> {first.caption}
          </p>
        )}
      </div>
    </article>
  );
}

export function PhotoStrip({ s }: { s: Story }) {
  const imgs = s.images ?? [];
  return (
    <article className="lay lay-pstrip">
      <Folio s={s} />
      <header className="pstrip-head">
        <div>
          <p className="kicker">{s.kicker}</p>
          <h1 className="headline">{s.title}</h1>
        </div>
        {s.lead && <p className="lead">{s.lead}</p>}
      </header>
      <div className="pstrip-row">
        {imgs.slice(0, 4).map((im, i) => (
          <figure key={im.src} className={i === 1 ? "wide" : ""}>
            <img src={im.src} alt={im.alt} />
          </figure>
        ))}
      </div>
      <ol className="pstrip-caps">
        {imgs.slice(0, 4).map((im, i) => (
          <li key={im.src} className={i === 1 ? "wide" : ""}>
            <b>{i + 1}</b> {im.caption}
          </li>
        ))}
      </ol>
    </article>
  );
}

export function PhotoPair({ s }: { s: Story }) {
  const [a, b, c] = s.images ?? [];
  return (
    <article className="lay lay-ppair">
      {a && (
        <figure className="ppair-a">
          <LivingPhoto src={a.src} alt={a.alt} ratio="auto" caption={false} />
        </figure>
      )}
      {b && (
        <figure className="ppair-b">
          <img src={b.src} alt={b.alt} />
        </figure>
      )}
      <header className="ppair-head">
        <p className="kicker">{s.kicker}</p>
        <h1 className="headline">{s.title}</h1>
        {s.lead && <p className="lead">{s.lead}</p>}
      </header>
      <div className="ppair-foot">
        {c && (
          <figure className="ppair-c">
            <img src={c.src} alt={c.alt} />
          </figure>
        )}
        <ol className="ppair-caps">
          {[a, b, c].filter(Boolean).map((im, i) => (
            <li key={im!.src}>
              <b>{i + 1}</b> {im!.caption}
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}

export function Dossier({ s }: { s: Story }) {
  return (
    <article className="lay lay-dossier">
      <Folio s={s} />
      <header className="dossier-head">
        <p className="kicker">{s.kicker}</p>
        <h1 className="headline">{s.title}</h1>
        {s.lead && <p className="lead">{s.lead}</p>}
      </header>
      <ol className="dossier-list">
        {s.items?.map((it, i) => (
          <li key={it.title}>
            <span className="d-num">{String(i + 1).padStart(2, "0")}</span>
            <h3>{it.title}</h3>
            <p>{it.text}</p>
          </li>
        ))}
      </ol>
    </article>
  );
}

export const LAYOUTS: Record<LayoutName, (p: { s: Story }) => React.ReactNode> = {
  poster: Poster,
  asym: Asym,
  thought: Thought,
  margins: Margins,
  photo: PhotoEssay,
  photoLead: PhotoLead,
  photoStrip: PhotoStrip,
  photoPair: PhotoPair,
  dossier: Dossier,
};
