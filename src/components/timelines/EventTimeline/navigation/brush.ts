import type { Scale, Span } from "../../scale";

/** A view of a few seconds in a record of days would be a hairline; the brush stays wide enough to grab. */
const MIN_BRUSH = 6;
/** How far from a handle a pointer still takes it. */
const EDGE = 8;
/** Below this width the handles stand outside the brush, so its middle is left to move it by. */
const ROOMY = 3 * EDGE;

/**
 * Where the view sits on the overview strip. Never wider than the strip: a broken scale ends a rounding error past
 * it, which would leave the shade before the brush a negative width.
 */
export function brushOf(scale: Scale, view: Span, plotPx: number) {
  const from = scale.x(view.start);
  const to = scale.x(view.end);
  const centre = (from + to) / 2;
  const width = Math.min(plotPx, Math.max(MIN_BRUSH, to - from));
  const left = Math.min(Math.max(0, centre - width / 2), plotPx - width);
  const out = width < ROOMY ? EDGE / 2 : 0;
  return { left, right: left + width, width, handles: [left - out, left + width + out] as const };
}

export type DragMode = "move" | "start" | "end" | "new";

/** What a press at `x` on the strip takes hold of. */
export function gripAt(x: number, { left, right, width }: { left: number; right: number; width: number }): DragMode {
  const inner = width < ROOMY ? 0 : EDGE;
  if (x >= left - EDGE && x < left + inner) return "start";
  if (x > right - inner && x <= right + EDGE) return "end";
  return x >= left && x <= right ? "move" : "new";
}
