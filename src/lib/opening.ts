// How a picture takes its place on the opening page. It fills the page when most
// of it stays visible; otherwise the page adapts to the picture.
export type PictureFit = "full" | "wide" | "tall";

export const VISIBLE_SHARE = 0.6;

// The ratio is width divided by height.
export function fitPicture(ratio: number, width: number, height: number): PictureFit {
  const page = width / height;
  if (Math.min(ratio / page, page / ratio) >= VISIBLE_SHARE) return "full";
  return ratio > page ? "wide" : "tall";
}

export type Layout = "thought" | "dossier" | "poster" | "asymmetry" | "classic";

// What a design needs to know about a note.
export type NoteShape = {
  words: number;
  picture: boolean;
  plain: boolean; // Only paragraphs and quotes
  firstWords: number; // Words in the first paragraph or quote
  items: number; // Top-level list items
  itemWords: number;
};

// The first rule that suits the note wins. The numbers come from the practice vault.
export function chooseLayout(note: NoteShape): Layout {
  if (!note.picture && note.plain && note.words <= 60 && note.firstWords >= note.words * 0.6)
    return "thought";
  if (note.items >= 4 && note.itemWords >= note.words * 0.6) return "dossier";
  if (note.picture) return "poster";
  if (note.words >= 300) return "asymmetry";
  return "classic";
}

// Each design has two compositions. Neighbours in an issue take turns, so two notes
// with the same design never look alike side by side.
export const compositionOf = (place: number): 0 | 1 => (place > 0 && place % 2 ? 1 : 0);
