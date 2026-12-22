import { describe, expect, it } from "vitest";
import { BAR_PX, bucketFor, eventsReadable } from "./resolution";
import { placeLabels, spaceOut } from "./labels";
import { clockFormats, ticksAcross, ticksFor, zoneOffset } from "./ticks";
import { activityOf, BREAK_PX, brokenScaleOf, gapsBetween } from "./breaks";
import { dragTo, stretchTo, zoomAt, type Plot } from "./hold";
import { boundsAround, clampSpan, MIN_SPAN, panBy, scaleOf, widthOf } from "./viewport";

const bounds = { start: 0, end: 100_000 };
const even: Plot = { px: 400, gaps: [], bounds };

describe("viewport", () => {
  it("keeps the instant under the pointer in place while zooming", () => {
    const view = zoomAt({ start: 20_000, end: 60_000 }, 100, 0.5, even);
    expect(widthOf(view)).toBe(20_000);
    expect((30_000 - view.start) / widthOf(view)).toBeCloseTo(0.25);
  });

  it("stops at the narrowest view", () => {
    const view = zoomAt({ start: 10_000, end: 13_000 }, 100, 0.1, even);
    expect(widthOf(view)).toBe(MIN_SPAN);
  });

  it("moves a view back inside instead of squeezing it", () => {
    expect(panBy({ start: 80_000, end: 95_000 }, 20_000, bounds)).toEqual({
      start: 85_000,
      end: 100_000,
    });
    expect(clampSpan({ start: -50_000, end: 200_000 }, bounds)).toEqual(bounds);
  });

  it("maps time to pixels and back", () => {
    const scale = scaleOf({ start: 1_000, end: 3_000 }, 200);
    expect(scale.x(2_000)).toBe(100);
    expect(scale.at(50)).toBe(1_500);
  });
});

describe("resolution", () => {
  it("gives each bar about three pixels, on a round step", () => {
    expect(bucketFor(60_000, 600)).toBe(500);
    expect(bucketFor(3 * 3_600_000, 900)).toBe(60_000);
    expect((3 * 3_600_000) / bucketFor(3 * 3_600_000, 900)).toBeLessThanOrEqual(900 / BAR_PX);
  });

  it("draws events one by one only while no bar is crowded", () => {
    const bar = (count: number) => ({ start: 0, end: 1, counts: { a: count - 1, b: 1 } });
    expect(eventsReadable([bar(2), bar(4)])).toBe(true);
    expect(eventsReadable([bar(2), bar(9)])).toBe(false);
  });
});

describe("ticksFor", () => {
  const utc = () => 0;

  it("picks a step whose labels do not touch", () => {
    const ticks = ticksFor({ start: 0, end: 60_000 }, 600, utc);
    expect(ticks[1].at - ticks[0].at).toBe(10_000);
    expect(ticks.every((t) => t.kind !== "time")).toBe(true);
  });

  it("marks midnight in the reader's zone as a day", () => {
    const day = Date.UTC(2026, 9, 14);
    const vienna = zoneOffset("Europe/Vienna");
    expect(vienna(day)).toBe(2 * 3_600_000);
    const ticks = ticksFor({ start: day - 12 * 3_600_000, end: day + 12 * 3_600_000 }, 800, vienna);
    expect(ticks.find((t) => t.kind === "day")?.at).toBe(day - 2 * 3_600_000);
  });
});

describe("ticks for dates that cannot be read or are out of range", () => {
  it.each([
    [NaN, NaN],
    [0, NaN],
    [NaN, 0],
    [-8.64e15, 8.64e15],
    [0, 1e17],
  ])("comes to an end from %d to %d", (start, end) => {
    expect(ticksFor({ start, end }, 600, () => 0).length).toBeLessThan(1_000);
  });
});

describe("ticks across a daylight-saving switch", () => {
  const DAY = 24 * 3_600_000;
  const clock = clockFormats("en-GB", "Europe/Vienna");
  const labels = (start: number, end: number, px = 600) => ticksFor({ start, end }, px, clock.offsetOf).map(clock.tick);

  it("stands every day at local midnight, in spring and in autumn", () => {
    expect(labels(Date.UTC(2026, 2, 27), Date.UTC(2026, 3, 1))).toEqual([
      "28 Mar",
      "29 Mar",
      "30 Mar",
      "31 Mar",
      "1 Apr",
    ]);
    expect(labels(Date.UTC(2026, 9, 23), Date.UTC(2026, 9, 28))).toEqual([
      "24 Oct",
      "25 Oct",
      "26 Oct",
      "27 Oct",
      "28 Oct",
    ]);
  });

  it("keeps the hours round on either side", () => {
    const hours = labels(Date.UTC(2026, 2, 28, 12), Date.UTC(2026, 2, 30, 12));
    expect(hours).toEqual(["18:00", "29 Mar", "06:00", "12:00", "18:00", "30 Mar", "06:00", "12:00"]);
  });

  it("marks the first instant of a day that has no midnight", () => {
    const santiago = clockFormats("en-GB", "America/Santiago");
    const span = { start: Date.UTC(2026, 8, 4, 12), end: Date.UTC(2026, 8, 8, 12) };
    expect(ticksFor(span, 400, santiago.offsetOf).map(santiago.tick)).toEqual(["5 Sept", "6 Sept", "7 Sept", "8 Sept"]);
  });

  it("keeps ticks through the hour that happens twice", () => {
    const start = Date.UTC(2026, 9, 25, 0);
    expect(labels(start, start + 2 * 3_600_000).length).toBeGreaterThan(6);
  });

  it("goes on to months and years, and never closer than a label is wide", () => {
    for (const days of [20, 60, 180, 365, 1_100, 4_000, 40_000, 400_000]) {
      const start = Date.UTC(2024, 4, 9);
      const ticks = ticksFor({ start, end: start + days * DAY }, 600, clock.offsetOf);
      const apart = ticks.slice(1).map((t, i) => ((t.at - ticks[i].at) / (days * DAY)) * 600);
      expect(Math.min(...apart), `${days} days`).toBeGreaterThan(50);
      expect(ticks.length, `${days} days`).toBeGreaterThan(1);
    }
    expect(labels(Date.UTC(2025, 10, 9), Date.UTC(2026, 6, 9))).toEqual([
      "1 Dec",
      "2026",
      "1 Feb",
      "1 Mar",
      "1 Apr",
      "1 May",
      "1 Jun",
      "1 Jul",
    ]);
  });
});

describe("labels", () => {
  it("keeps a label that would overprint the one before it quiet", () => {
    const marks = [
      { x: 10, width: 60 },
      { x: 40, width: 60 },
      { x: 80, width: 60 },
    ];
    expect(placeLabels(marks, 300)).toEqual(["right", undefined, "right"]);
  });

  it("turns a label at the right edge to the left of its mark", () => {
    expect(placeLabels([{ x: 280, width: 60 }], 300)).toEqual(["left"]);
  });

  it("keeps items at least the distance apart", () => {
    expect(spaceOut([{ x: 0 }, { x: 5 }, { x: 12 }], 10).map((i) => i.x)).toEqual([0, 12]);
  });
});

describe("broken axis", () => {
  const HOUR = 3_600_000;
  const DAY = 24 * HOUR;
  const bar = (start: number, end: number, count = 1) => ({ start, end, counts: { a: count } });

  it("finds the quiet stretches between activity, not before the first or after the last", () => {
    expect(
      gapsBetween([
        { start: 10, end: 20 },
        { start: 15, end: 30 },
        { start: 50, end: 50 },
        { start: 90, end: 95 },
      ]),
    ).toEqual([
      { start: 30, end: 50 },
      { start: 50, end: 90 },
    ]);
  });

  it("takes the view's bars where they reach and the overview's beyond them", () => {
    const active = activityOf([bar(100, 110), bar(110, 120, 0)], [bar(0, 200), bar(200, 400, 0)], [500]);
    expect(active).toEqual([
      expect.objectContaining({ start: 100, end: 110 }),
      { start: 0, end: 100 },
      { start: 110, end: 200 },
      { start: 500, end: 500 },
    ]);
  });

  it("draws a stretch as it is up to a quarter of the plot and as a break from three tenths, with no jump between", () => {
    const across = (share: number) => {
      const gap = { start: 1_000_000, end: 1_000_000 + share * 10_000_000 };
      const scale = brokenScaleOf({ start: 0, end: 10_000_000 }, 1000, [gap]);
      return scale.x(gap.end) - scale.x(gap.start);
    };
    expect(across(0.1)).toBeCloseTo(100);
    expect(across(0.25)).toBeCloseTo(250);
    expect(across(0.3)).toBeCloseTo(BREAK_PX);
    expect(across(0.8)).toBeCloseTo(BREAK_PX);
    const steps = Array.from({ length: 101 }, (_, i) => across(0.24 + i * 0.0007));
    expect(Math.max(...steps.slice(1).map((d, i) => Math.abs(d - steps[i])))).toBeLessThan(6);
  });

  it("folds a long quiet stretch into a break and keeps one rate either side", () => {
    const view = { start: 0, end: 4 * DAY };
    const quiet = { start: 6 * HOUR, end: 3 * DAY + 18 * HOUR };
    const scale = brokenScaleOf(view, 1000, [quiet]);
    expect(scale.breaks).toHaveLength(1);
    const [b] = scale.breaks;
    expect(b.to - b.from).toBe(BREAK_PX);
    expect(scale.x(quiet.start)).toBeCloseTo(b.from);
    expect(scale.x(quiet.end)).toBeCloseTo(b.to);
    expect(scale.x(view.end)).toBeCloseTo(1000);
    expect(scale.x(HOUR) - scale.x(0)).toBeCloseTo(scale.x(view.end) - scale.x(view.end - HOUR));
    for (const ms of [HOUR, quiet.start + DAY, view.end - HOUR]) expect(scale.at(scale.x(ms))).toBeCloseTo(ms, 3);
  });

  it("leaves a short quiet stretch, and a view that is nearly all quiet, at one rate", () => {
    expect(brokenScaleOf({ start: 0, end: 100 }, 1000, [{ start: 40, end: 50 }]).breaks).toEqual([]);
    expect(brokenScaleOf({ start: 0, end: 100 }, 1000, [{ start: -10, end: 99 }]).breaks).toEqual([]);
  });

  it("puts ticks on each side of a break and none inside it", () => {
    const view = { start: 0, end: 4 * DAY };
    const quiet = { start: 6 * HOUR, end: 3 * DAY + 18 * HOUR };
    const scale = brokenScaleOf(view, 1000, [quiet]);
    const ticks = ticksAcross(view, 1000, scale.breaks, () => 0);
    expect(ticks.some((t) => t.at < quiet.start)).toBe(true);
    expect(ticks.some((t) => t.at > quiet.end)).toBe(true);
    expect(ticks.filter((t) => t.at > quiet.start && t.at < quiet.end)).toEqual([]);
    expect(ticks.length).toBeGreaterThan(ticksFor(view, 1000, () => 0).length / 2);
  });
});

describe("a view on a broken axis", () => {
  const HOUR = 3_600_000;
  const DAY = 24 * HOUR;
  /* Two busy half-days with five quiet days between them. */
  const plot: Plot = {
    px: 600,
    gaps: [{ start: 12 * HOUR, end: 6 * DAY - 12 * HOUR }],
    bounds: boundsAround(0, 6 * DAY),
  };
  const drawn = (view: { start: number; end: number }) => brokenScaleOf(view, plot.px, plot.gaps);

  it("keeps the instant under the pointer at every step of the wheel, in and out again", () => {
    for (const at of [3 * HOUR, 6 * DAY - 9 * HOUR, 6 * DAY - 11.9 * HOUR]) {
      const px = drawn(plot.bounds).x(at);
      let view = plot.bounds;
      for (let i = 0; i < 40; i++) {
        view = zoomAt(view, px, 0.8, plot);
        expect(drawn(view).x(at), `${at / HOUR}h, step ${i}`).toBeCloseTo(px, 0);
      }
      for (let i = 0; i < 60; i++) view = zoomAt(view, px, 1.25, plot);
      expect(view).toEqual(plot.bounds);
    }
  });

  it("keeps the instant where every stretch between two events may fold", () => {
    const events = [0, 4, 8, 12, 132, 135, 140, 144].map((h) => h * HOUR);
    const gaps = events.slice(1).map((end, i) => ({ start: events[i], end }));
    const each: Plot = { px: 600, gaps, bounds: boundsAround(0, 144 * HOUR) };
    for (const at of events) {
      let view = each.bounds;
      const px = brokenScaleOf(view, 600, gaps).x(at);
      for (let i = 0; i < 60; i++) {
        view = zoomAt(view, px, 0.9, each);
        expect(brokenScaleOf(view, 600, gaps).x(at), `${at / HOUR}h, step ${i}`).toBeCloseTo(px, 0);
      }
    }
  });

  it("opens a break zoomed in on, instead of narrowing what lies beside it for ever", () => {
    const at = 2 * DAY;
    const px = drawn(plot.bounds).x(at);
    let view = plot.bounds;
    for (let i = 0; i < 60; i++) {
      view = zoomAt(view, px, 0.8, plot);
      expect(drawn(view).x(at)).toBeCloseTo(px, 0);
    }
    expect(widthOf(view)).toBe(MIN_SPAN);
  });

  it("keeps two instants under two fingers, either side of a break or on one", () => {
    for (const [a, b] of [
      [6 * HOUR, 6 * DAY - 6 * HOUR],
      [6 * DAY - 8 * HOUR, 6 * DAY - 4 * HOUR],
    ]) {
      let view = plot.bounds;
      const [xa, xb] = [drawn(view).x(a), drawn(view).x(b)];
      for (let by = 1; by <= 120; by++) {
        view = stretchTo(view, [a, b], [xa, xb + by], plot);
        expect(drawn(view).x(a)).toBeCloseTo(xa, 0);
        expect(drawn(view).x(b)).toBeCloseTo(xb + by, 0);
      }
    }
  });

  it("moves with the finger across a break, and stands still at the end of the record", () => {
    let view = zoomAt(plot.bounds, 600, 0.5, plot);
    const at = 6 * DAY - 6 * HOUR;
    for (let i = 0; i < 20; i++) {
      const x = drawn(view).x(at);
      const next = dragTo(view, x, x + 10, plot);
      if (next.start > plot.bounds.start) expect(drawn(next).x(at)).toBeCloseTo(x + 10, 0);
      view = next;
    }
    const first = dragTo(plot.bounds, 0, 5_000, { ...plot, px: 600 });
    expect(first).toEqual(plot.bounds);
    const edge = dragTo(zoomAt(plot.bounds, 0, 0.5, plot), 300, 360, plot);
    expect(edge.start).toBe(plot.bounds.start);
    expect(dragTo(edge, 300, 360, plot)).toEqual(edge);
  });

  it("folds the quiet between two short bursts, whose margins are all the rest of the record", () => {
    const record = boundsAround(0, 30 * DAY + HOUR);
    expect(brokenScaleOf(record, 600, [{ start: HOUR, end: 30 * DAY }]).breaks).toHaveLength(1);
  });
});
