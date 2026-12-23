/** One period of a seismograph: what lies above the line, what lies below, what could not be told apart. */
export type SeismographPoint = { at: string; until?: string; above: number; below: number; unknown?: number };

const DAY = 86_400_000;

/**
 * Where a period ends: its `until`, else the next period's start, else as
 * long as the period before it (a day when it is the only one).
 */
export function bucketEnd(points: SeismographPoint[], index: number): number {
  const point = points[index];
  const at = Date.parse(point.at);
  if (point.until) return Date.parse(point.until);
  const next = points[index + 1];
  if (next) return Date.parse(next.at);
  const previous = points[index - 1];
  return at + (previous ? at - Date.parse(previous.at) : DAY);
}

/** A pulse's shape over its period: quiet at the edges, its full count at the middle. */
const shape = [
  [0, 0],
  [0.32, 0.06],
  [0.5, 1],
  [0.68, 0.06],
  [0.999, 0],
] as const;

export type PulsePoint = { x: number; above: number; below: number; index: number };

/** The traces drawn: each period one pulse up for `above` and one down for `below`. */
export function pulses(points: SeismographPoint[]): PulsePoint[] {
  return points.flatMap((point, index) => {
    const at = Date.parse(point.at);
    const length = bucketEnd(points, index) - at;
    return shape.map(([part, height]) => ({
      x: at + length * part,
      above: point.above * height,
      below: -point.below * height,
      index,
    }));
  });
}

/** The middle of a period, where its pulse peaks. */
export function bucketMiddle(points: SeismographPoint[], index: number): number {
  const at = Date.parse(points[index].at);
  return at + (bucketEnd(points, index) - at) / 2;
}

/** From the start of the first period to the end of the last, as the time axis runs. */
function span(points: SeismographPoint[]) {
  const from = Date.parse(points[0].at);
  return { from, length: bucketEnd(points, points.length - 1) - from || 1 };
}

/** Where a period's middle stands along the time axis, from 0 to 1. */
export function shareOf(points: SeismographPoint[], index: number): number {
  const { from, length } = span(points);
  return (bucketMiddle(points, index) - from) / length;
}

/** The period at a share of the time axis: the last one that has started there. */
export function periodAt(points: SeismographPoint[], share: number): number {
  const { from, length } = span(points);
  return Math.max(
    0,
    points.findLastIndex((point) => Date.parse(point.at) <= from + share * length),
  );
}

/**
 * The periods worth a label: the highest `above` counts, at most `count`,
 * at least a quarter of the periods apart so the labels do not collide.
 */
export function peaks(points: SeismographPoint[], count: number): number[] {
  const spacing = Math.max(1, points.length / 4);
  const chosen: number[] = [];
  const order = points.map((_, index) => index).sort((a, b) => points[b].above - points[a].above);
  for (const index of order) {
    if (chosen.length >= count || points[index].above <= 0) break;
    if (chosen.every((other) => Math.abs(other - index) >= spacing)) chosen.push(index);
  }
  return chosen;
}

/**
 * The periods the time axis labels, about one per 150 px. Periods of whole
 * days are labelled at an even distance. Shorter ones are labelled at the
 * start of a day, or at a round hour (1, 2, 3, 6, 12) while there is room for
 * it. The day is the one `at` is written in: "2026-10-01T00:00+02:00" starts one.
 */
export function labelledPeriods(points: SeismographPoint[], width: number): number[] {
  const all = points.map((_, index) => index);
  const room = Math.max(2, Math.floor(width / 150));
  const even = (indexes: number[]) => {
    const stride = Math.max(1, Math.ceil(indexes.length / room));
    return indexes.filter((_, at) => at % stride === 0);
  };
  if (points.length < 2 || Date.parse(points[1].at) - Date.parse(points[0].at) >= DAY) return even(all);
  const minutes = points.map(({ at }) => {
    const time = /T(\d\d):(\d\d)/.exec(at);
    return time ? Number(time[1]) * 60 + Number(time[2]) : 0;
  });
  for (const hours of [1, 2, 3, 6, 12]) {
    const round = all.filter((index) => minutes[index] % (hours * 60) === 0);
    if (round.length && round.length <= room) return round;
  }
  const midnights = all.filter((index) => minutes[index] === 0);
  return even(midnights.length ? midnights : all);
}

/** The period a key moves the selection to; -1 is none selected. */
export function stepSelection(index: number, count: number, key: string): number | null {
  if (count === 0) return null;
  const page = Math.max(1, Math.round(count / 10));
  switch (key) {
    case "ArrowRight":
    case "ArrowUp":
      return index < 0 ? 0 : Math.min(count - 1, index + 1);
    case "ArrowLeft":
    case "ArrowDown":
      return index < 0 ? count - 1 : Math.max(0, index - 1);
    case "PageUp":
      return Math.min(count - 1, Math.max(0, index) + page);
    case "PageDown":
      return Math.max(0, (index < 0 ? count - 1 : index) - page);
    case "Home":
      return 0;
    case "End":
      return count - 1;
  }
  return null;
}

/*
 * The count ticks above the line at round steps (1, 2 or 5 times a power of
 * ten, never less than one whole), about three of them, from 0 to the first step past `top`. A
 * logarithmic scale takes powers of ten instead.
 */
export function countTicks(top: number, scale: "linear" | "sqrt" | "log"): number[] {
  if (top <= 0) return [0];
  if (scale === "log") {
    const ticks = [0];
    for (let t = 1; t <= top; t *= 10) ticks.push(t);
    return ticks;
  }
  const rough = Math.max(1, top / 3);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? 10 * power;
  const ticks = [];
  for (let t = 0; t < top + step; t += step) ticks.push(t);
  return ticks;
}
