import { useMemo } from "react";

// Созвездие прямых связей: от заметки к соседям тянутся нити с искрой-кометой.
export type Star = { id: string; label: string; kind: "out" | "in" | "both" };

const W = 420;
const H = 240;

export function Constellation({
  center,
  stars,
  onPick,
}: {
  center: string;
  stars: Star[];
  onPick: (id: string) => void;
}) {
  const pts = useMemo(() => {
    const n = stars.length;
    return stars.map((s, i) => {
      const a = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2 + (n % 2 ? 0 : 0.25);
      const wob = 0.82 + 0.18 * Math.sin(i * 2.3 + n);
      return { ...s, x: W / 2 + Math.cos(a) * 165 * wob, y: H / 2 + Math.sin(a) * 82 * wob };
    });
  }, [stars]);
  const cx = W / 2;
  const cy = H / 2;
  return (
    <svg className="constellation" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Связи заметки">
      <defs>
        <filter id="glow" filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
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
      <g key={center}>
        {pts.map((p, i) => {
          const len = Math.hypot(p.x - cx, p.y - cy);
          const delay = 0.6 + i * 0.4;
          const dur = Math.max(0.9, len / 110);
          const ang = (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI;
          return (
            <g key={p.id} className="thread on">
              <linearGradient
                id={`silk-${i}`}
                gradientUnits="userSpaceOnUse"
                x1={cx}
                y1={cy}
                x2={p.x}
                y2={p.y}
              >
                <stop offset="0" stopColor="#fff3d2" stopOpacity="0.95" />
                <stop offset="1" stopColor="#fff3d2" stopOpacity={p.kind === "in" ? 0.15 : 0.35} />
              </linearGradient>
              <line
                x1={cx}
                y1={cy}
                x2={p.x}
                y2={p.y}
                stroke={`url(#silk-${i})`}
                filter="url(#glow)"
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
                    "--dx": p.x - cx,
                    "--dy": p.y - cy,
                    animationDelay: `${delay}s`,
                    animationDuration: `${dur}s`,
                  } as React.CSSProperties
                }
              >
                <g transform={`translate(${cx} ${cy}) rotate(${ang})`} filter="url(#spark)">
                  <path
                    d="M2.2 0 C2.2 -1.7 0.4 -2 -1.6 -1.3 L-28 0 L-1.6 1.3 C0.4 2 2.2 1.7 2.2 0 Z"
                    fill="url(#tail)"
                  />
                  <circle r="2" fill="#ffffff" />
                </g>
              </g>
            </g>
          );
        })}
      </g>
      <g className="star on">
        <circle className="glint" cx={cx} cy={cy} r="3.4" filter="url(#glow)" />
      </g>
      {pts.map((p) => {
        const side = p.x < 70 ? "start" : p.x > W - 70 ? "end" : "middle";
        const label = p.label.length > 30 ? `${p.label.slice(0, 28)}…` : p.label;
        return (
          <g
            key={p.id}
            className={`star ${p.kind}`}
            role="link"
            tabIndex={0}
            onClick={() => onPick(p.id)}
            onKeyDown={(e) => e.key === "Enter" && onPick(p.id)}
          >
            <circle cx={p.x} cy={p.y} r="16" fill="transparent" />
            <circle className="glint" cx={p.x} cy={p.y} r="2" filter="url(#glow)" />
            <text x={p.x} y={p.y > cy ? p.y + 16 : p.y - 9} textAnchor={side}>
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
