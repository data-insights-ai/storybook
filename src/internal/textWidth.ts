import { useSyncExternalStore } from "react";

/** The types a drawing sets its labels in: the small mono one of axes and details, the medium one of names. */
const faces = {
  code: { size: "--di-font-size-200", family: "--di-font-code", weight: 400, px: 11, em: 0.6 },
  name: { size: "--di-font-size-300", family: "--di-font-ui", weight: 500, px: 12, em: 0.58 },
};

const widths = new Map<string, number>();
let context: CanvasRenderingContext2D | null | undefined;
let loads = 0;

/** How wide `text` is drawn, in px, before it is drawn. Without a document it is reckoned from its length. */
export function textWidth(text: string, face: keyof typeof faces = "code"): number {
  const { size, family, weight, px, em } = faces[face];
  if (typeof document === "undefined") return [...text].length * px * em;
  context ??= document.createElement("canvas").getContext("2d");
  const root = getComputedStyle(document.documentElement);
  const drawn = parseFloat(root.getPropertyValue(size)) * parseFloat(root.fontSize) || px;
  if (!context) return [...text].length * drawn * em;
  const font = `${weight} ${drawn}px ${root.getPropertyValue(family).trim() || "monospace"}`;
  const key = `${loads} ${font} ${text}`;
  const known = widths.get(key);
  if (known !== undefined) return known;
  context.font = font;
  const width = context.measureText(text).width;
  if (widths.size > 5000) widths.clear();
  widths.set(key, width);
  return width;
}

function follow(change: () => void) {
  const loaded = () => {
    loads++;
    change();
  };
  document.fonts?.addEventListener("loadingdone", loaded);
  return () => document.fonts?.removeEventListener("loadingdone", loaded);
}

/** Draws again when a face has arrived, since text measured before stood in the fallback one. Counts the arrivals. */
export const useFontLoads = (): number =>
  useSyncExternalStore(
    follow,
    () => loads,
    () => 0,
  );
