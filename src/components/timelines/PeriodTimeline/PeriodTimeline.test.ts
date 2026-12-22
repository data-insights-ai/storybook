import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { axisRange, needsYear, PeriodTimeline } from "./PeriodTimeline";

const draw = (props: Partial<ComponentProps<typeof PeriodTimeline>>) =>
  renderToStaticMarkup(createElement(PeriodTimeline, { label: "Terms", rows: [], formatDate: (iso) => iso, ...props }));

const at = (iso: string) => Date.parse(iso);

describe("needsYear", () => {
  it("leaves the year out within one year and eleven months", () => {
    expect(needsYear(at("2026-01-01"), at("2026-11-30"))).toBe(false);
  });
  it("names it across a year, even for days", () => {
    expect(needsYear(at("2026-12-20"), at("2027-01-10"))).toBe(true);
  });
  it("names it for nearly a year in one year", () => {
    expect(needsYear(at("2026-01-01"), at("2026-12-31"))).toBe(true);
  });
});

describe("axisRange", () => {
  it("takes plain numbers as points on the axis", () => {
    const rows = [
      {
        id: "mon",
        label: "Mon",
        spans: [
          { start: 60, end: 420 },
          { start: 1260, end: 1440 },
        ],
      },
    ];
    expect(axisRange(rows)).toEqual({ start: 60, end: 1440 });
    expect(axisRange(rows, undefined, 0, 1440)).toEqual({ start: 0, end: 1440 });
  });
  it("reads ISO dates and reaches the grace end and the marker", () => {
    const rows = [
      { id: "a", label: "Pro", spans: [{ start: "2026-10-22", end: "2027-05-10", graceEnd: "2027-05-24" }] },
    ];
    expect(axisRange(rows, { at: "2026-10-01" })).toEqual({ start: at("2026-10-01"), end: at("2027-05-24") });
  });
});

describe("PeriodTimeline", () => {
  const day = [{ id: "mon", label: "Mon", spans: [{ start: 480, end: 960 }] }];

  it("draws no axis without a point to stand on it", () => {
    expect(draw({})).not.toMatch(/NaN|Infinity|1970/);
  });
  it("leaves out a span whose date cannot be read, and draws the rest", () => {
    const spans = [
      { start: "soon", end: "2026-05-01" },
      { start: "2026-01-01", end: "2026-03-01" },
    ];
    const html = draw({ rows: [{ id: "a", label: "Pro", spans }] });
    expect(html).toContain("2026-01-01T00:00:00.000Z");
    expect(html).not.toContain("NaN");
    expect(html.match(/di-period-bar/g)).toHaveLength(1);
  });
  it("sets a tick flush only at an end of the axis", () => {
    const ticks = [8, 12, 16].map((h) => ({ at: h * 60, label: String(h) }));
    expect(draw({ rows: day, from: 0, to: 1440, ticks })).not.toMatch(/is-start|is-end/);
    const ends = [0, 1440].map((at) => ({ at, label: String(at) }));
    expect(draw({ rows: day, from: 0, to: 1440, ticks: ends })).toMatch(/is-start.*is-end/);
  });
  it("leaves out a marker and a tick beyond the axis", () => {
    const html = draw({
      rows: day,
      from: 0,
      to: 1440,
      marker: { at: 2000, label: "Now" },
      ticks: [{ at: 1500, label: "25" }],
    });
    expect(html).not.toMatch(/Now|di-period-now|>25</);
  });
});
