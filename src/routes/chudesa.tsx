import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { LivingPhoto } from "./-living-photo";

// Демо «чудес»: чернила, дышащая картинка, созвездие связей, капля.
export const Route = createFileRoute("/chudesa")({
  component: Chudesa,
});

const calm = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function animate(ms: number, step: (t: number) => void) {
  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    step(1 - Math.pow(1 - t, 3));
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function InkTitle({ text, run }: { text: string; run: number }) {
  const disp = useRef<SVGFEDisplacementMapElement>(null);
  const blur = useRef<SVGFEGaussianBlurElement>(null);
  const turb = useRef<SVGFETurbulenceElement>(null);
  const [op, setOp] = useState(0);
  useEffect(() => {
    if (calm()) {
      disp.current?.setAttribute("scale", "0");
      blur.current?.setAttribute("stdDeviation", "0");
      setOp(1);
      return;
    }
    turb.current?.setAttribute("seed", String(Math.floor(Math.random() * 100)));
    animate(2600, (k) => {
      disp.current?.setAttribute("scale", String(40 * (1 - k) + 1.2));
      blur.current?.setAttribute("stdDeviation", String(6 * (1 - k)));
      setOp(Math.min(1, k * 1.6));
    });
  }, [run]);
  return (
    <svg className="ink-title" viewBox="0 0 600 90" role="img" aria-label={text}>
      <defs>
        <filter id={`ink-${run}`} x="-10%" y="-40%" width="120%" height="180%">
          <feTurbulence ref={turb} type="fractalNoise" baseFrequency="0.035" numOctaves="3" />
          <feDisplacementMap ref={disp} in="SourceGraphic" scale="40" />
          <feGaussianBlur ref={blur} stdDeviation="6" />
        </filter>
      </defs>
      <text x="300" y="62" textAnchor="middle" filter={`url(#ink-${run})`} opacity={op}>
        {text}
      </text>
    </svg>
  );
}

function BreathingPicture() {
  const box = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  useEffect(() => {
    if (calm()) return;
    const onMove = (e: PointerEvent) => {
      const r = box.current?.getBoundingClientRect();
      if (!r) return;
      setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      setTilt({ x: (e.gamma ?? 0) / 40, y: ((e.beta ?? 45) - 45) / 40 });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("deviceorientation", onTilt);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, []);
  const layer = (depth: number) => ({
    transform: `translate(${tilt.x * depth}px, ${tilt.y * depth * 0.6}px)`,
  });
  return (
    <div className="picture" ref={box}>
      <div className="kenburns">
        <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="400" height="260" fill="#1d2440" />
          <g style={layer(4)} className="layer">
            {Array.from({ length: 40 }, (_, i) => (
              <circle
                key={i}
                className="twinkle"
                style={{ animationDelay: `${(i * 0.37) % 4}s` }}
                cx={(i * 97) % 400}
                cy={(i * 53) % 150}
                r={i % 5 === 0 ? 1.6 : 0.9}
                fill="#f3ead8"
              />
            ))}
            <circle cx="300" cy="62" r="26" fill="#f3e4b8" />
            <circle cx="311" cy="55" r="24" fill="#1d2440" />
          </g>
          <g style={layer(10)} className="layer">
            <path d="M-20 200 Q 80 120 180 170 T 420 150 V 280 H -20 Z" fill="#2c3559" />
          </g>
          <g style={layer(18)} className="layer">
            <path d="M-20 230 Q 120 170 240 215 T 420 200 V 280 H -20 Z" fill="#3a3f52" />
            <g fill="#232633">
              <path d="M70 215 l14 -46 l14 46 Z" />
              <path d="M92 220 l10 -32 l10 32 Z" />
              <path d="M330 208 l12 -40 l12 40 Z" />
            </g>
          </g>
          <g style={layer(28)} className="layer">
            <path d="M-20 260 Q 200 225 420 255 V 280 H -20 Z" fill="#17192a" />
            <g className="owl-sil" fill="#0e0f1a" transform="translate(0 -22)">
              <ellipse cx="210" cy="236" rx="11" ry="14" />
              <path d="M200 225 l3 -8 l4 6 Z M220 225 l-3 -8 l-4 6 Z" />
              <circle cx="206" cy="230" r="2.3" fill="#f3e4b8" className="blink" />
              <circle cx="214" cy="230" r="2.3" fill="#f3e4b8" className="blink" />
            </g>
          </g>
        </svg>
      </div>
      <div className="dust" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${i * 0.9}s` }} />
        ))}
      </div>
    </div>
  );
}

const STARS = [
  { id: "a", x: 60, y: 60, t: "Сон о маяке" },
  { id: "b", x: 170, y: 35, t: "Колесо Года" },
  { id: "c", x: 270, y: 90, t: "Эссе о терпении", side: true },
  { id: "d", x: 140, y: 140, t: "Книга о садах" },
  { id: "e", x: 330, y: 160, t: "Мысль у моря" },
];
const LINKS: [string, string][] = [
  ["a", "b"],
  ["b", "c"],
  ["a", "d"],
  ["d", "c"],
  ["c", "e"],
];

function Constellation({ run }: { run: number }) {
  const [active, setActive] = useState("c");
  const [wave, setWave] = useState(0);
  const pos = Object.fromEntries(STARS.map((s) => [s.id, s]));
  const pick = (id: string) => {
    setActive(id);
    setWave((v) => v + 1);
  };
  // Нити тянутся от выбранной звезды к соседям; остальные — тусклым следом.
  const threads = LINKS.map(([p, q]) => {
    const on = p === active || q === active;
    const [from, to] = q === active ? [pos[q], pos[p]] : [pos[p], pos[q]];
    const len = Math.hypot(to.x - from.x, to.y - from.y);
    return { on, from, to, len };
  });
  let order = 0;
  return (
    <svg
      className="constellation"
      viewBox="0 0 400 200"
      role="img"
      aria-label="Связи заметок как созвездие"
    >
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.1" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="spark" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="3.2" result="wide" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.8" result="near" />
          <feMerge>
            <feMergeNode in="wide" />
            <feMergeNode in="wide" />
            <feMergeNode in="near" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id="tail" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffe6a8" stopOpacity="0" />
          <stop offset="0.7" stopColor="#ffe9b8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fffdf4" stopOpacity="1" />
        </linearGradient>
      </defs>
      <g key={`${run}-${wave}`}>
        {threads.map((t, i) => {
          const delay = (t.on ? order++ : 3 + i * 0.2) * 0.55;
          const dur = Math.max(0.9, t.len / 110);
          return (
            <g key={i} className={t.on ? "thread on" : "thread"}>
              {t.on && (
                <linearGradient
                  id={`silk-${i}`}
                  gradientUnits="userSpaceOnUse"
                  x1={t.from.x}
                  y1={t.from.y}
                  x2={t.to.x}
                  y2={t.to.y}
                >
                  <stop offset="0" stopColor="#fff3d2" stopOpacity="0.95" />
                  <stop offset="1" stopColor="#fff3d2" stopOpacity="0.3" />
                </linearGradient>
              )}
              <line
                stroke={t.on ? `url(#silk-${i})` : undefined}
                x1={t.from.x}
                y1={t.from.y}
                x2={t.to.x}
                y2={t.to.y}
                filter={t.on ? "url(#glow)" : undefined}
                style={
                  {
                    "--len": t.len,
                    animationDelay: `${delay}s`,
                    animationDuration: `${dur}s`,
                  } as React.CSSProperties
                }
              />
              {t.on && (
                <g
                  className="comet"
                  style={
                    {
                      "--dx": t.to.x - t.from.x,
                      "--dy": t.to.y - t.from.y,
                      animationDelay: `${delay}s`,
                      animationDuration: `${dur}s`,
                    } as React.CSSProperties
                  }
                >
                  <g
                    transform={`translate(${t.from.x} ${t.from.y}) rotate(${(Math.atan2(t.to.y - t.from.y, t.to.x - t.from.x) * 180) / Math.PI})`}
                    filter="url(#spark)"
                  >
                    <path
                      d="M2.2 0 C2.2 -1.7 0.4 -2 -1.6 -1.3 L-28 0 L-1.6 1.3 C0.4 2 2.2 1.7 2.2 0 Z"
                      fill="url(#tail)"
                    />
                    <circle r="2" fill="#ffffff" />
                  </g>
                </g>
              )}
            </g>
          );
        })}
      </g>
      {STARS.map((s) => (
        <g key={s.id} className={`star ${s.id === active ? "on" : ""}`} onClick={() => pick(s.id)}>
          <circle cx={s.x} cy={s.y} r="16" fill="transparent" />
          <circle
            className="glint"
            cx={s.x}
            cy={s.y}
            r={s.id === active ? 5 : 3.2}
            filter="url(#glow)"
          />
          <text
            x={"side" in s ? s.x + 10 : s.x}
            y={"side" in s ? s.y + 3 : s.y + 22}
            textAnchor={"side" in s ? "start" : "middle"}
          >
            {s.t}
          </text>
        </g>
      ))}
    </svg>
  );
}

function InkDrops() {
  const [drops, setDrops] = useState<{ id: number; x: number; y: number }[]>([]);
  const add = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const d = { id: Date.now(), x: e.clientX - r.left, y: e.clientY - r.top };
    setDrops((v) => [...v.slice(-6), d]);
  };
  return (
    <div className="dropzone" onPointerDown={add}>
      <svg width="0" height="0" aria-hidden="true">
        <filter id="blot">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="14" />
        </filter>
      </svg>
      {drops.map((d) => (
        <span key={d.id} className="drop" style={{ left: d.x, top: d.y }} />
      ))}
      <p>Коснись бумаги</p>
    </div>
  );
}

function Chudesa() {
  const [run, setRun] = useState(0);
  return (
    <main className="demo">
      <header>
        <p className="kicker">Noctua · демонстрация чудес</p>
        <InkTitle text="Чернила проступают" run={run} />
        <button type="button" onClick={() => setRun((v) => v + 1)}>
          Ещё раз
        </button>
      </header>

      <section>
        <h2>Живое фото</h2>
        <p className="note">
          Туман плывёт, свет дышит, ближний лес и дальний сдвигаются по-разному, если наклонить
          айпад или повести мышкой.
        </p>
        <LivingPhoto />
      </section>

      <section>
        <h2>Живая картинка</h2>
        <p className="note">
          Медленно дышит; на айпаде сдвигается за наклоном, на маке — за мышкой. Слои плывут с
          разной скоростью — так работает «глубина».
        </p>
        <BreathingPicture />
      </section>

      <section>
        <h2>Связи — созвездием</h2>
        <p className="note">
          Нити прорисовываются по очереди. Нажми на звезду — загорятся её связи.
        </p>
        <Constellation run={run} />
      </section>

      <section>
        <h2>Чернильная капля</h2>
        <p className="note">Так может отвечать касание ссылки.</p>
        <InkDrops />
      </section>
    </main>
  );
}
