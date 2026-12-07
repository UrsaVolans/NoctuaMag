import { useMemo } from "react";

// Звёздная карта связей, отпечатанная на газетной полосе: от заметки к прямым
// соседям тянутся нити с искрой-кометой, дальше — бледнее — соседи соседей.
export type Star = { id: string; label: string; kind: "out" | "in" | "both" };
export type FarStar = { id: string; label: string; parent: string };

const W = 1000;
const H = 600;
const CX = W / 2;
const CY = H / 2;

const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function Constellation({
  center,
  stars,
  far = [],
  onPick,
}: {
  center: string;
  stars: Star[];
  far?: FarStar[];
  onPick: (id: string) => void;
}) {
  const { near, outer } = useMemo(() => {
    const n = stars.length;
    const near = stars.map((s, i) => {
      const a = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2;
      const wob = 0.88 + 0.12 * Math.sin(i * 2.3 + n);
      return { ...s, a, x: CX + Math.cos(a) * 270 * wob, y: CY + Math.sin(a) * 150 * wob };
    });
    const byParent = new Map<string, FarStar[]>();
    for (const f of far) byParent.set(f.parent, [...(byParent.get(f.parent) ?? []), f]);
    const outer = near.flatMap((p) => {
      const kids = byParent.get(p.id) ?? [];
      return kids.map((k, j) => {
        const spread = 0.42;
        const a =
          p.a +
          (kids.length === 1
            ? 0
            : (j / (kids.length - 1) - 0.5) * spread * Math.min(kids.length, 3));
        const r = 1 + 0.06 * (j % 2);
        return {
          ...k,
          px: p.x,
          py: p.y,
          x: CX + Math.cos(a) * 455 * r,
          y: CY + Math.sin(a) * 262 * r,
        };
      });
    });
    return { near, outer };
  }, [stars, far]);

  const wave2 = 0.6 + near.length * 0.35 + 0.6;
  return (
    <svg
      className="constellation chart"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Связи заметки"
    >
      <defs>
        <filter id="glow" filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="spark" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="4" result="wide" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="1" result="near" />
          <feMerge>
            <feMergeNode in="wide" />
            <feMergeNode in="wide" />
            <feMergeNode in="near" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id="tail" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: "var(--gold)", stopOpacity: 0 }} />
          <stop offset="0.7" style={{ stopColor: "var(--gold)", stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: "var(--spark)", stopOpacity: 1 }} />
        </linearGradient>
      </defs>
      <g className="orbits" aria-hidden="true">
        <ellipse cx={CX} cy={CY} rx={270} ry={150} />
        <ellipse cx={CX} cy={CY} rx={455} ry={262} />
      </g>
      <g key={center}>
        {near.map((p, i) => (
          <Thread
            key={p.id}
            i={i}
            x1={CX}
            y1={CY}
            x2={p.x}
            y2={p.y}
            delay={0.6 + i * 0.35}
            strong={p.kind !== "in"}
          />
        ))}
        {outer.map((p, i) => (
          <Thread
            key={`f-${p.id}-${p.parent}`}
            i={100 + i}
            x1={p.px}
            y1={p.py}
            x2={p.x}
            y2={p.y}
            delay={wave2 + i * 0.18}
            faint
          />
        ))}
      </g>
      <g className="star center">
        <circle className="glint" cx={CX} cy={CY} r="7" filter="url(#glow)" />
      </g>
      {outer.map((p) => (
        <StarMark
          key={`fs-${p.id}`}
          id={p.id}
          x={p.x}
          y={p.y}
          label={short(p.label, 26)}
          r={2.6}
          cls="star far"
          onPick={onPick}
        />
      ))}
      {near.map((p) => (
        <StarMark
          key={p.id}
          id={p.id}
          x={p.x}
          y={p.y}
          label={short(p.label, 34)}
          r={4.5}
          cls={`star ${p.kind}`}
          onPick={onPick}
        />
      ))}
    </svg>
  );
}

function Thread({
  i,
  x1,
  y1,
  x2,
  y2,
  delay,
  strong,
  faint,
}: {
  i: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  delay: number;
  strong?: boolean;
  faint?: boolean;
}) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const dur = Math.max(0.9, len / 260);
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <g className={`thread on${faint ? " faint" : ""}`}>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="var(--gold)"
        strokeOpacity={faint ? 0.45 : strong ? 0.9 : 0.55}
        filter={faint ? undefined : "url(#glow)"}
        style={
          {
            "--len": len,
            animationDelay: `${delay}s`,
            animationDuration: `${dur}s`,
          } as React.CSSProperties
        }
      />
      <g
        className="comet"
        style={
          {
            "--dx": x2 - x1,
            "--dy": y2 - y1,
            animationDelay: `${delay}s`,
            animationDuration: `${dur}s`,
          } as React.CSSProperties
        }
      >
        <g
          transform={`translate(${x1} ${y1}) rotate(${ang}) scale(${faint ? 0.7 : 1.4})`}
          filter="url(#spark)"
        >
          <path
            d="M2.2 0 C2.2 -1.7 0.4 -2 -1.6 -1.3 L-28 0 L-1.6 1.3 C0.4 2 2.2 1.7 2.2 0 Z"
            fill="url(#tail)"
          />
          <circle r="2" style={{ fill: "var(--spark)" }} />
        </g>
      </g>
    </g>
  );
}

function StarMark({
  id,
  x,
  y,
  label,
  r,
  cls,
  onPick,
}: {
  id: string;
  x: number;
  y: number;
  label: string;
  r: number;
  cls: string;
  onPick: (id: string) => void;
}) {
  const anchor = x < CX - 120 ? "end" : x > CX + 120 ? "start" : "middle";
  const dx = anchor === "end" ? -10 : anchor === "start" ? 10 : 0;
  const dy = anchor === "middle" ? (y > CY ? 26 : -14) : 5;
  return (
    <g
      className={cls}
      role="link"
      tabIndex={0}
      onClick={() => onPick(id)}
      onKeyDown={(e) => e.key === "Enter" && onPick(id)}
    >
      <circle cx={x} cy={y} r="22" fill="transparent" />
      <circle className="glint" cx={x} cy={y} r={r} filter="url(#glow)" />
      <text x={x + dx} y={y + dy} textAnchor={anchor}>
        {label}
      </text>
    </g>
  );
}
