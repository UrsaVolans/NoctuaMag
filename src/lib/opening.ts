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
