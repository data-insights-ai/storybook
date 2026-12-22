import type { Scale, Span } from "../../scale";

/** A view of a few seconds in a record of days would be a hairline; the brush stays wide enough to grab. */
const MIN_BRUSH = 6;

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
  return { left, right: left + width, width, centre };
}
