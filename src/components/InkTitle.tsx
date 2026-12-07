import { useEffect, useId, useRef } from "react";

// Заголовок проступает чернилами: рваный край, размытие, потом резкость.
// С `once` чернила проступают только у первого заголовка за визит: когда
// листаешь, одинаковая анимация на каждой статье утомляет (правило проекта).
let inkedThisVisit = false;

export function InkTitle({
  once = false,
  children,
  as = "h1",
  className,
}: {
  children: React.ReactNode;
  as?: "h1" | "h2";
  className?: string;
  once?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const disp = useRef<SVGFEDisplacementMapElement>(null);
  const blur = useRef<SVGFEGaussianBlurElement>(null);
  const el = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const h = el.current;
    if (!h) return;
    if ((once && inkedThisVisit) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      h.style.filter = "none";
      h.style.opacity = "1";
      return;
    }
    if (once) inkedThisVisit = true;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 2400);
      const k = 1 - Math.pow(1 - t, 3);
      disp.current?.setAttribute("scale", String(36 * (1 - k)));
      blur.current?.setAttribute("stdDeviation", String(5 * (1 - k)));
      h.style.opacity = String(Math.min(1, k * 1.7));
      if (t < 1) raf = requestAnimationFrame(tick);
      else h.style.filter = "none";
    };
    h.style.filter = `url(#ink-${id})`;
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [id, children, once]);
  const Tag = as;
  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <filter id={`ink-${id}`} x="-5%" y="-30%" width="110%" height="160%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.035"
            numOctaves="3"
            seed={(id.length * 7) % 97}
          />
          <feDisplacementMap ref={disp} in="SourceGraphic" scale="36" />
          <feGaussianBlur ref={blur} stdDeviation="5" />
        </filter>
      </svg>
      <Tag ref={el} className={className} style={{ opacity: 0 }}>
        {children}
      </Tag>
    </>
  );
}
