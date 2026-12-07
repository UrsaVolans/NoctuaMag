import { useEffect, useState } from "react";

// Тыцалка бумаги: выбор тона страницы, запоминается в этом браузере.
const PAPERS = [
  { id: "cream", label: "Кремовая" },
  { id: "light", label: "Светлая" },
  { id: "mist", label: "Туманная" },
] as const;
type Paper = (typeof PAPERS)[number]["id"];

const read = (): Paper => {
  try {
    const v = localStorage.getItem("noctua.paper");
    return PAPERS.some((p) => p.id === v) ? (v as Paper) : "cream";
  } catch {
    return "cream";
  }
};

export function PaperSwitch() {
  const [paper, setPaper] = useState<Paper>(read);
  useEffect(() => {
    document.documentElement.dataset.paper = paper;
    try {
      localStorage.setItem("noctua.paper", paper);
    } catch {
      /* без памяти — не страшно */
    }
  }, [paper]);
  return (
    <div className="papers" role="group" aria-label="Бумага">
      {PAPERS.map((p) => (
        <button
          key={p.id}
          type="button"
          className={`paper-chip paper-${p.id}`}
          aria-pressed={paper === p.id}
          title={p.label}
          onClick={() => setPaper(p.id)}
        >
          <span className="swatch" aria-hidden="true" />
          <span className="paper-name">{p.label}</span>
        </button>
      ))}
    </div>
  );
}
