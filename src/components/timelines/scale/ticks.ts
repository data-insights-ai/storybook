import { textWidth } from "./labels";
import { segmentsOf, type AxisBreak } from "./breaks";
import { widthOf, type Span } from "./viewport";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const STEPS = [
  SECOND,
  2 * SECOND,
  5 * SECOND,
  10 * SECOND,
  15 * SECOND,
  30 * SECOND,
  MINUTE,
  2 * MINUTE,
  5 * MINUTE,
  10 * MINUTE,
  15 * MINUTE,
  30 * MINUTE,
  HOUR,
  2 * HOUR,
  3 * HOUR,
  6 * HOUR,
  12 * HOUR,
  DAY,
  2 * DAY,
  7 * DAY,
];

/* Past weeks the calendar counts: months, then years. */
const MONTH_STEPS = [1, 2, 3, 6, 12, 24, 60, 120, 240, 600, 1_200, 6_000, 12_000];
const SHORTEST_MONTH = 28 * DAY;

export const TICK_FONT = 11;
const LABEL_GAP = 28;

export type TickKind = "year" | "day" | "time" | "second";
export type Tick = { at: number; kind: TickKind };

// Milliseconds the zone is ahead of UTC at that instant, so ticks land on the reader's round hours.
export function zoneOffset(timeZone: string): (ms: number) => number {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  return (ms) => {
    const part = Object.fromEntries(format.formatToParts(ms).map((p) => [p.type, Number(p.value)]));
    const wall = Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute, part.second);
    return wall - Math.floor(ms / SECOND) * SECOND;
  };
}

// Seconds need hh:mm:ss; anything coarser fits hh:mm or a short date in the same width.
const labelChars = (step: number) => (step < MINUTE ? 8 : 6);

/** The instant a clock in the zone shows `wall`; for a time a switch skips, the first instant after it. */
function instantOf(wall: number, offsetOf: (ms: number) => number): number {
  const near = wall - offsetOf(wall);
  return Math.max(near, wall - offsetOf(near));
}

/** The wall times from `from` on that a step longer than an hour lands on. */
function* wallTimes(from: number, step: number | undefined, months: number) {
  if (step !== undefined) {
    for (let wall = Math.ceil(from / step) * step; ; wall += step) yield wall;
  }
  const first = new Date(from);
  const month = Math.floor((first.getUTCFullYear() * 12 + first.getUTCMonth()) / months) * months;
  for (let next = month; ; next += months) yield Date.UTC(Math.floor(next / 12), next % 12, 1);
}

/** Ticks on the reader's round hours, midnights, months and years, no closer than a label is wide. */
export function ticksFor(span: Span, plotPx: number, offsetOf: (ms: number) => number): Tick[] {
  const msPerPx = widthOf(span) / Math.max(1, plotPx);
  const room = (s: number) => (textWidth("0".repeat(labelChars(s)), TICK_FONT) + LABEL_GAP) * msPerPx;
  const step = STEPS.find((s) => s >= room(s));
  const months = MONTH_STEPS.find((n) => n * SHORTEST_MONTH >= room(DAY)) ?? MONTH_STEPS[MONTH_STEPS.length - 1];
  const kindOf = (local: number): TickKind => {
    if (local % DAY !== 0) return step !== undefined && step < MINUTE ? "second" : "time";
    return step === undefined && new Date(local).getUTCMonth() === 0 ? "year" : "day";
  };
  const offset = offsetOf(span.start);
  const ticks: Tick[] = [];
  if (step !== undefined && step <= HOUR) {
    // By the instant, so the hour a switch repeats has its ticks twice.
    for (let at = Math.ceil((span.start + offset) / step) * step - offset; at <= span.end; at += step)
      ticks.push({ at, kind: kindOf(at + offsetOf(at)) });
    return ticks;
  }
  for (const wall of wallTimes(span.start + offset, step, months)) {
    const at = instantOf(wall, offsetOf);
    // Asked this way round, a date that cannot be read ends the loop too.
    if (!(at <= span.end)) return ticks;
    // An hour the switch skips has no tick; a day whose midnight it skips starts right after.
    const skipped = at + offsetOf(at) !== wall && wall % DAY !== 0;
    if (at >= span.start && !skipped) ticks.push({ at, kind: kindOf(wall) });
  }
  return ticks;
}

/** Dates and times in the reader's language and zone; the component ships no words of its own. */
export function clockFormats(locale: string, timeZone: string) {
  const make = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { hourCycle: "h23", timeZone, ...options });
  const year = make({ year: "numeric" });
  const day = make({ day: "numeric", month: "short" });
  const time = make({ hour: "2-digit", minute: "2-digit" });
  const clock = make({ hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return {
    tick: (tick: Tick) => ({ year, day, time, second: clock })[tick.kind].format(tick.at),
    offsetOf: zoneOffset(timeZone),
  };
}

/** Ticks on a broken axis: each stretch between breaks at the one rate they share, none inside a break. */
export function ticksAcross(span: Span, plotPx: number, breaks: AxisBreak[], offsetOf: (ms: number) => number): Tick[] {
  if (breaks.length === 0) return ticksFor(span, plotPx, offsetOf);
  return segmentsOf(span, plotPx, breaks).flatMap((segment) => ticksFor(segment, segment.px, offsetOf));
}
