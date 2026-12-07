import { useEffect, useState } from "react";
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
// Формат кадра (вертикаль/горизонталь) учитывается: кадры не режутся «под
// ячейку», а ячейки подстраиваются под кадры.
type Img = { src: string; alt: string; caption?: string };

function useAspects(imgs: Img[]): number[] | null {
  const [asp, setAsp] = useState<number[] | null>(null);
  const key = imgs.map((i) => i.src).join("|");
  useEffect(() => {
    let alive = true;
    Promise.all(
      imgs.map(
        (im) =>
          new Promise<number>((res) => {
            const el = new Image();
            el.onload = () => res(el.naturalWidth / el.naturalHeight || 1.5);
            el.onerror = () => res(1.5);
            el.src = im.src;
          }),
      ),
    ).then((a) => alive && setAsp(a));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return asp;
}

const isPortrait = (a: number) => a < 0.95;

// Ряд кадров одной высоты: ширина каждого — по его пропорциям, без обрезки.
function Row({ imgs, asp, start = 1 }: { imgs: Img[]; asp: number[]; start?: number }) {
  return (
    <div className="jrow">
      {imgs.map((im, i) => (
        <figure key={im.src} style={{ flexGrow: asp[i], flexBasis: 0 }}>
          <img src={im.src} alt={im.alt} style={{ aspectRatio: String(asp[i]) }} />
          {im.caption && (
            <figcaption>
              <b>{start + i}</b> {im.caption}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}

const Main = ({ im }: { im: Img }) => (
  <figure className="pmain">
    <LivingPhoto src={im.src} alt={im.alt} ratio="auto" caption={false} />
  </figure>
);

export function PhotoLead({ s }: { s: Story }) {
  const imgs = s.images ?? [];
  const asp = useAspects(imgs);
  if (!asp || !imgs.length) return <article className="lay" />;
  const [first, ...rest] = imgs;
  const land = !isPortrait(asp[0]);
  const head = (
    <>
      <p className="kicker">{s.kicker}</p>
      <h1 className="headline">{s.title}</h1>
      {s.lead && <p className="lead">{s.lead}</p>}
    </>
  );
  const cap1 = first.caption && (
    <p className="plead-cap">
      <b>1</b> {first.caption}
    </p>
  );
  return land ? (
    <article className="lay lay-plead land">
      <Main im={first} />
      <div className="plead-under">
        <div className="plead-text">
          {head}
          {cap1}
        </div>
        <Row imgs={rest.slice(0, 3)} asp={asp.slice(1, 4)} start={2} />
      </div>
    </article>
  ) : (
    <article className="lay lay-plead port">
      <Main im={first} />
      <div className="plead-side">
        <p className="folio">
          <span>Noctua</span>
          <span>{s.date}</span>
        </p>
        {head}
        <div className="plead-bottom">
          <Row imgs={rest.slice(0, 3)} asp={asp.slice(1, 4)} start={2} />
          {cap1}
        </div>
      </div>
    </article>
  );
}

export function PhotoStrip({ s }: { s: Story }) {
  const imgs = (s.images ?? []).slice(0, 4);
  const asp = useAspects(imgs);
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
      {asp && <Row imgs={imgs} asp={asp} />}
    </article>
  );
}

export function PhotoPair({ s }: { s: Story }) {
  const imgs = (s.images ?? []).slice(0, 3);
  const asp = useAspects(imgs);
  if (!asp || imgs.length < 2) return <article className="lay" />;
  // Вертикальный кадр — в высокую колонку, горизонтальный — в широкую ячейку.
  const order = imgs.map((im, i) => ({ im, a: asp[i], n: i + 1 }));
  const tall = order.find((o) => isPortrait(o.a));
  const others = order.filter((o) => o !== tall);
  const caps = (
    <ol className="ppair-caps">
      {order.map((o) => (
        <li key={o.im.src}>
          <b>{o.n}</b> {o.im.caption}
        </li>
      ))}
    </ol>
  );
  const head = (
    <header className="ppair-head">
      <p className="kicker">{s.kicker}</p>
      <h1 className="headline">{s.title}</h1>
      {s.lead && <p className="lead">{s.lead}</p>}
    </header>
  );
  if (tall) {
    const [wide, detail] = others;
    return (
      <article className="lay lay-ppair mixed">
        <figure className="pp-tall">
          <LivingPhoto src={tall.im.src} alt={tall.im.alt} ratio="auto" caption={false} />
          <span className="pnum">{tall.n}</span>
        </figure>
        {wide && (
          <figure className="pp-wide">
            <img src={wide.im.src} alt={wide.im.alt} />
            <span className="pnum">{wide.n}</span>
          </figure>
        )}
        <div className="pp-text">
          {head}
          <div className="pp-foot">
            {detail && (
              <figure className="pp-detail">
                <img
                  src={detail.im.src}
                  alt={detail.im.alt}
                  style={{ aspectRatio: String(detail.a) }}
                />
              </figure>
            )}
            {caps}
          </div>
        </div>
      </article>
    );
  }
  const [a, b, c] = order;
  return (
    <article className="lay lay-ppair">
      <figure className="ppair-a">
        <LivingPhoto src={a.im.src} alt={a.im.alt} ratio="auto" caption={false} />
        <span className="pnum">1</span>
      </figure>
      <figure className="ppair-b">
        <img src={b.im.src} alt={b.im.alt} />
        <span className="pnum">2</span>
      </figure>
      {head}
      <div className="ppair-foot">
        {c && (
          <figure className="ppair-c">
            <img src={c.im.src} alt={c.im.alt} style={{ aspectRatio: String(c.a) }} />
            <span className="pnum">3</span>
          </figure>
        )}
        {caps}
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
