import { breakWidth, brokenScaleOf, foldOf, type BrokenScale } from "./breaks";
import { clampSpan, MIN_SPAN, widthOf, type Span } from "./viewport";

/** What a view is drawn on: the plot's width, the empty stretches it may fold, and everything there is to see. */
export type Plot = { px: number; gaps: Span[]; bounds: Span };

/** Halves the way between two values, to the last for which `holds` and the first for which it does not. */
function between(low: number, high: number, holds: (value: number) => boolean): [number, number] {
  let [from, to] = [low, high];
  for (let i = 0; i < 44; i++) {
    const middle = (from + to) / 2;
    if (holds(middle)) from = middle;
    else to = middle;
  }
  return [from, to];
}

/** How wide a gap is drawn in a view `width` long whose time runs at `rate` outside its breaks. */
function gapPx(gap: Span, width: number, rate: number, plotPx: number): number {
  const fold = foldOf((widthOf(gap) * plotPx) / width, plotPx);
  return widthOf(gap) * rate * (1 - fold) + breakWidth(plotPx) * fold;
}

/** The instant drawn `px` right of `from`, left of it when negative, in a view `width` long. */
function instantAt(from: number, px: number, rate: number, width: number, { gaps, px: plotPx }: Plot): number {
  const way = Math.sign(px);
  let at = from;
  let left = Math.abs(px);
  for (const gap of way < 0 ? [...gaps].reverse() : gaps) {
    const [near, far] = way < 0 ? [gap.end, gap.start] : [gap.start, gap.end];
    const before = (near - at) * way * rate;
    if (before < 0) continue;
    const across = before + gapPx(gap, width, rate, plotPx);
    if (across > left) break;
    left -= across;
    at = far;
  }
  return at + (way * left) / rate;
}

/** The view that draws `at` at `px`, if it were `width` long; `folded` when `at` lies in a break. */
function viewFor(at: number, px: number, rate: number, width: number, folded: boolean, plot: Plot): Span {
  const { px: plotPx, gaps } = plot;
  const reach = (from: number, by: number) => instantAt(from, by, rate, width, plot);
  const view = { start: reach(at, -px), end: reach(at, plotPx - px) };
  const gap = gaps.find((g) => at > g.start && at < g.end);
  if (!gap || (!folded && view.start >= gap.start && view.end <= gap.end)) return view;
  // `at` is a place in the gap's drawn pixels, and the rest of the plot lies either side of them.
  const drawn = gapPx(gap, width, rate, plotPx);
  const from = px - ((at - gap.start) / widthOf(gap)) * drawn;
  const to = from + drawn;
  return {
    start: from > 0 ? reach(gap.start, -from) : gap.end - to / rate,
    end: to < plotPx ? reach(gap.end, plotPx - to) : gap.start + (plotPx - from) / rate,
  };
}

/** The views that may draw `at` at `px`, and time at `rate` or close to it. */
function candidates(at: number, px: number, rate: number, folded: boolean, whole: Plot): Span[] {
  const { px: plotPx } = whole;
  // At least a quarter of a plot is time at the common rate, so a gap shorter than a sixteenth of it never folds.
  const gaps = whole.gaps.filter((g) => widthOf(g) * rate * 16 > plotPx);
  const plot = { ...whole, gaps };
  const viewOf = (width: number) => viewFor(at, px, rate, width, folded, plot);
  const xIn = (view: Span) => brokenScaleOf(view, plotPx, gaps).x(at);
  // How far a gap folds depends on the view's length, and that on what is folded: the longer, the less folds.
  const longest = plotPx / rate + gaps.reduce((sum, g) => sum + widthOf(g), 0);
  const lengths = between(MIN_SPAN / 2, longest, (length) => widthOf(viewOf(length)) > length);
  // Where a gap only just fits, no view has the exact rate: the one that has the gap gives way at one end.
  const views = lengths.map(viewOf);
  const [{ start, end }] = views;
  const [from] = between(at - longest, at, (value) => xIn({ start: value, end }) > px);
  const [, to] = between(at, at + longest, (value) => xIn({ start, end: value }) > px);
  const even = { start: at - px / rate, end: at + (plotPx - px) / rate };
  return [...views, even, { start: from, end }, { start, end: to }];
}

/** The view that draws `at` at `px` and time as near to `rate` pixels a millisecond as its breaks allow. */
function holding(at: number, px: number, rate: number, folded: boolean, opening: boolean, plot: Plot): Span {
  const { px: plotPx, gaps, bounds } = plot;
  const pace = Math.min(rate, plotPx / MIN_SPAN);
  let view = bounds;
  let nearest = Infinity;
  for (const next of candidates(at, px, pace, folded, plot)) {
    const scale = brokenScaleOf(next, plotPx, gaps);
    const off = Math.abs(scale.x(at) - px) * 1_000 + Math.abs(Math.log(scale.rate / pace));
    if (off < nearest - 0.01) [view, nearest] = [next, off];
  }
  const gap = folded && opening ? gaps.find((g) => at > g.start && at < g.end) : undefined;
  if (gap && widthOf(view) - widthOf(gap) < widthOf(view) * 0.05) {
    // Zoomed in on a break until little else is left: it opens, as wide as `at` allows.
    const fits = [
      px > 0 ? ((at - gap.start) * plotPx) / px : Infinity,
      px < plotPx ? ((gap.end - at) * plotPx) / (plotPx - px) : Infinity,
    ];
    const inside = Math.min(...fits) * 0.999;
    const start = at - (px / plotPx) * inside;
    view = { start, end: start + inside };
  }
  if (view.start <= bounds.start && view.end >= bounds.end) return bounds;
  // Past an end of the record the view stands at that end, at the same rate.
  if (view.start < bounds.start) return clampSpan(holding(bounds.start, 0, rate, false, false, plot), bounds);
  if (view.end > bounds.end) return clampSpan(holding(bounds.end, plotPx, rate, false, false, plot), bounds);
  return clampSpan(view, bounds);
}

/** The instant drawn at `px`, and whether it lies in a break; at a break's very edge it is what the edge stands on. */
function grab(scale: BrokenScale, px: number): { at: number; folded: boolean } {
  const cut = scale.breaks.find((b) => px > b.from - 1 && px < b.to + 1);
  if (!cut) return { at: scale.at(px), folded: false };
  if (px < cut.from + 1) return { at: cut.start, folded: false };
  if (px > cut.to - 1) return { at: cut.end, folded: false };
  return { at: scale.at(px), folded: true };
}

/** The view `factor` times as wide, below 1 closer; the instant drawn at `px` stays there. */
export function zoomAt(view: Span, px: number, factor: number, plot: Plot): Span {
  if (plot.px <= 0) return view;
  const scale = brokenScaleOf(view, plot.px, plot.gaps);
  const { at, folded } = grab(scale, px);
  return holding(at, px, scale.rate / factor, folded, factor < 1, plot);
}

/** `zoomAt` the middle of the plot, or the end of the break that lies there: a button never zooms into the empty. */
export function zoomMiddle(view: Span, factor: number, plot: Plot): Span {
  const middle = plot.px / 2;
  const cut = brokenScaleOf(view, plot.px, plot.gaps).breaks.find((b) => middle > b.from && middle < b.to);
  if (!cut) return zoomAt(view, middle, factor, plot);
  return zoomAt(view, middle - cut.from < cut.to - middle ? cut.from : cut.to, factor, plot);
}

/** The view moved so that the instant drawn at `from` is drawn at `to`. */
export function dragTo(view: Span, from: number, to: number, plot: Plot): Span {
  if (plot.px <= 0) return view;
  const scale = brokenScaleOf(view, plot.px, plot.gaps);
  const { at, folded } = grab(scale, from);
  return holding(at, to, scale.rate, folded, false, plot);
}

/** The view that draws two instants at two places, `xa` left of `xb`. */
export function stretchTo(view: Span, [a, b]: [number, number], [xa, xb]: [number, number], plot: Plot): Span {
  const scale = brokenScaleOf(view, plot.px, plot.gaps);
  // Only the time drawn at the common rate stretches; a break between the two keeps its width.
  let busy = b - a;
  let px = xb - xa;
  for (const cut of scale.breaks) {
    const within = Math.max(0, Math.min(b, cut.end) - Math.max(a, cut.start));
    busy -= within;
    px -= (within / widthOf(cut)) * (cut.to - cut.from);
  }
  const rate = busy > 0 ? Math.max(px, 1) / busy : scale.rate;
  const folded = scale.breaks.some((cut) => a > cut.start && a < cut.end);
  return holding(a, xa, rate, folded, rate > scale.rate, plot);
}
