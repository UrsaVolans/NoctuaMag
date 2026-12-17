import { createFileRoute } from "@tanstack/react-router";
import { type LayoutName, type Story, LAYOUTS } from "~/components/Layouts";
import { PaperSwitch } from "~/components/PaperSwitch";

// Preview layouts using fictitious notes.
export const Route = createFileRoute("/layouts")({
  ssr: false,
  component: Layouts,
});

const U = (id: string, w = 1600, h?: number) =>
  `https://images.unsplash.com/photo-${id}?w=${w}${h ? `&h=${h}` : ""}&q=70&fm=jpg&fit=crop`;
const IMG = {
  forest: U("1769006352025-1a429e69398f"),
  book: U("1692835059682-65bc789cd88c"),
  night: U("1652811231425-8b6f2a720989"),
  sea: U("1517078755283-57f3738bd05c"),
  field: U("1691061128529-c655a846cdd7"),
  fieldTall: U("1691061128529-c655a846cdd7", 900, 1300),
  bookTall: U("1692835059682-65bc789cd88c", 900, 1250),
  seaTall: U("1517078755283-57f3738bd05c", 900, 1300),
};

const P = (...ps: string[]) => ps.map((p) => `<p>${p}</p>`).join("");
const LONG = P(
  "Fog rolls in from the sea without warning. A minute ago the lighthouse was visible. Now all that remains is a low, steady sound, like a great animal breathing in its sleep.",
  "On mornings like this, my thoughts grow hazy in a way I have come to like. They drift like unmoored boats. One brushes another, and suddenly there is a connection that was missing yesterday.",
  "Perhaps that is why old mapmakers loved blank spaces. A gap on a map is an invitation to draw an island, a city, or a long-necked monster.",
  "<h3>A map that grows</h3>",
  "Notes are like that map. Each new note adds a shore. At first the shores stand alone. Then bridges appear between them: a link, a quotation, a recurring dream.",
  "A year later you open an old note and find a whole coastline around it. You had no idea it was there when you wrote the first line.",
  "The fog lifts by noon. The lighthouse reappears and the boats return. Something of the morning lingers: a reluctance to give things their final names too quickly.",
);

const STORIES: { name: LayoutName; title: string; when: string; s: Story }[] = [
  {
    name: "poster",
    title: "Poster",
    when: "For a note that opens with an image",
    s: {
      kicker: "Chronicle · Walk",
      title: "The morning the forest disappeared",
      date: "December 7, 2026",
      lead: "The fog swallowed the path in ten minutes, leaving only light between the trunks.",
      hero: { src: IMG.forest, alt: "Misty forest", credit: "Pascal Debrunner, Unsplash" },
    },
  },
  {
    name: "asym",
    title: "Asymmetry",
    when: "For a long note with no images",
    s: {
      kicker: "Knowledge · Essay",
      title: "Blank spaces on the map",
      date: "December 3, 2026",
      lead: "Why a blank space is an invitation.",
      html: LONG,
    },
  },
  {
    name: "thought",
    title: "Full-page thought",
    when: "For a short idea, quotation, or insight",
    s: {
      kicker: "Knowledge · Idea",
      title: "Patience",
      date: "December 1, 2026",
      quote: "Patience means staying close to something long enough to see what it becomes.",
    },
  },
  {
    name: "margins",
    title: "Margin notes",
    when: "For a medium-length note with links",
    s: {
      kicker: "Knowledge · Practice",
      title: "Two pages a day",
      date: "November 28, 2026",
      lead: "A small goal that feels easy to start.",
      html: P(
        "Two pages is so little that you can sit down without bracing yourself. Write your two pages and stop with a clear conscience.",
        "In a week you have fourteen pages. In a month you have sixty. More importantly, returning to the desk becomes a habit.",
        "Pick a goal you can meet on a bad day. The good days will take care of the rest.",
      ),
      quote: "The good days will take care of the rest.",
      margin: [
        "Related: Small steps",
        "The library dream, November 12",
        "See also: writing journal",
      ],
    },
  },
  {
    name: "photoLead",
    title: "Photo: lead image",
    when: "One lead image with smaller details",
    s: {
      kicker: "Chronicle · Observations",
      title: "Five shades of silence",
      date: "November 20, 2026",
      lead: "The week I photographed only silent things.",
      images: [
        {
          src: IMG.sea,
          alt: "Trees in water and fog",
          caption: "The island in the bay at eight in the morning.",
        },
        {
          src: IMG.fieldTall,
          alt: "House in the fog",
          caption: "The house you can only half see.",
        },
        {
          src: IMG.bookTall,
          alt: "Book and candle",
          caption: "Evening. The page where I fell asleep.",
        },
        { src: IMG.night, alt: "Stars over a mountain", caption: "A sky in no hurry." },
      ],
    },
  },
  {
    name: "photoStrip",
    title: "Photo: strip",
    when: "Equal images in a row with numbered captions",
    s: {
      kicker: "Chronicle · Observations",
      title: "Five shades of silence",
      date: "November 20, 2026",
      lead: "The week I photographed only silent things.",
      images: [
        {
          src: IMG.sea,
          alt: "Trees in water and fog",
          caption: "The island in the bay at eight in the morning.",
        },
        {
          src: IMG.fieldTall,
          alt: "House in the fog",
          caption: "The house you can only half see.",
        },
        { src: IMG.night, alt: "Stars over a mountain", caption: "A sky in no hurry." },
        {
          src: IMG.bookTall,
          alt: "Book and candle",
          caption: "Evening. The page where I fell asleep.",
        },
      ],
    },
  },
  {
    name: "photoPair",
    title: "Photo: pair and detail",
    when: "Two main images meet in the center, with a third for detail",
    s: {
      kicker: "Chronicle · Observations",
      title: "Five shades of silence",
      date: "November 20, 2026",
      lead: "The week I photographed only silent things.",
      images: [
        { src: IMG.field, alt: "House in the fog", caption: "The house you can only half see." },
        {
          src: IMG.bookTall,
          alt: "Book and candle",
          caption: "Evening. The page where I fell asleep.",
        },
        { src: IMG.night, alt: "Stars over a mountain", caption: "A sky in no hurry." },
      ],
    },
  },
  {
    name: "dossier",
    title: "Dossier list",
    when: "For a note organized as a list",
    s: {
      kicker: "Projects · List",
      title: "What to take into the winter garden",
      date: "November 15, 2026",
      lead: "A short list for anyone heading into the garden after sunset.",
      items: [
        {
          title: "Lantern",
          text: "A warm, dim light that shows the path without chasing away the dark.",
        },
        { title: "Thermos", text: "Rosehip tea. Your hands need something warm to hold." },
        { title: "Notebook", text: "A small one with grid paper. Thoughts in the cold are short." },
        { title: "Scarf", text: "The longest one you can find. You could wrap a thought in it." },
        {
          title: "Patience",
          text: "Your eyes take about twenty minutes to adjust to the dark. Give them time.",
        },
        { title: "Company", text: "Or a little solitude. Either will do." },
      ],
    },
  },
];

function Layouts() {
  return (
    <main className="layouts">
      <header className="layouts-head">
        <PaperSwitch />
        <p className="kicker">Noctua · Page layouts</p>
        <h1 className="toc-title">Page layouts</h1>
        <p className="note">
          Fictitious notes and photographs from Unsplash. Each layout suits the note's content, and
          consecutive notes use different layouts.
        </p>
      </header>
      {STORIES.map(({ name, title, when, s }, i) => {
        const L = LAYOUTS[name];
        return (
          <section key={name} className="spread-wrap">
            <p className="spread-label">
              <span className="num">{String(i + 1).padStart(2, "0")}</span> {title}{" "}
              <em>— {when}</em>
            </p>
            <div className="spread">
              <L s={s} />
            </div>
          </section>
        );
      })}
    </main>
  );
}
