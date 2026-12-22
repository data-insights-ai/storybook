import { afterEach, expect, test, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { act, useLayoutEffect, useState, type ComponentProps } from "react";
import "../../../styles/styles.css";
import { EventTimeline } from "./EventTimeline";
import { useTimelineView, type TimelineNavigation } from "./navigation/useTimelineView";
import type { TimelineBar, TimelineEvent, TimelineSpan } from "../types";

const HOUR = 3_600_000;
const PLOT = 600;
const series = [{ id: "a", label: "Reading" }];
const event = (id: string, at: number, lane?: string): TimelineEvent => ({ id, at, series: "a", lane });
/** Two busy half-days with five quiet days between them: the default axis breaks there. */
const TWO_DAYS = [0, 4, 8, 12, 132, 135, 140, 144].map((h) => event(`e${h}`, h * HOUR));
const RECORD = { start: -3 * HOUR, end: 147 * HOUR };

let root: Root | undefined;
let navigation: TimelineNavigation;

type Props = Partial<ComponentProps<typeof EventTimeline>> & { bounds?: TimelineSpan; start?: TimelineSpan };

function Harness({ bounds = RECORD, start, ...props }: Props) {
  const [selected, setSelected] = useState<TimelineSpan | null>(start ?? null);
  const nav = useTimelineView({ bounds, selected, onSettle: setSelected });
  useLayoutEffect(() => {
    navigation = nav;
  });
  return (
    <EventTimeline
      navigation={nav}
      title="Sequence"
      label="Plot"
      instructions={[]}
      loadingLabel="Loading"
      zoomInLabel="Zoom in"
      zoomOutLabel="Zoom out"
      backLabel="Back"
      wholeLabel="Whole"
      helpLabel="Keys"
      series={series}
      scaleNote=""
      locale="en"
      timeZone="UTC"
      loading={false}
      {...props}
    />
  );
}

async function draw(props: Props = {}) {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement("div");
  host.style.width = `${PLOT}px`;
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root!.render(<Harness {...props} />));
  return document.querySelector<HTMLElement>(".di-timeline-stage")!;
}

afterEach(async () => {
  await act(async () => root?.unmount());
  document.body.replaceChildren();
});

const stage = () => document.querySelector<HTMLElement>(".di-timeline-stage")!;
const left = () => stage().getBoundingClientRect().left;
/** Where the events' lines stand, left to right. */
const lines = () =>
  [...(document.querySelector(".di-timeline-stem")?.getAttribute("d") ?? "").matchAll(/M(-?[\d.]+)/g)].map((m) =>
    Number(m[1]),
  );
/** How far the drawn path runs, from its absolute and relative x coordinates. */
const extent = (selector: string) => {
  const boxes = [...document.querySelectorAll<SVGGraphicsElement>(selector)].map((el) => el.getBBox());
  return { from: Math.min(...boxes.map((b) => b.x)), to: Math.max(...boxes.map((b) => b.x + b.width)) };
};
const width = () => navigation.view.end - navigation.view.start;

async function wheel(px: number, init: WheelEventInit) {
  await act(async () =>
    stage().dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, clientX: left() + px, ...init })),
  );
}

async function pointer(type: string, px: number, init: PointerEventInit = {}, target: Element = stage()) {
  await act(async () =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        pointerType: "mouse",
        button: 0,
        clientX: left() + px,
        clientY: stage().getBoundingClientRect().top + 60,
        ...init,
      }),
    ),
  );
}

async function press(px: number, target?: Element) {
  await pointer("pointerdown", px, {}, target);
  await pointer("pointerup", px, {}, target);
}

async function doubleClick(px: number, target: Element = stage()) {
  await press(px, target);
  await press(px, target);
  await act(async () =>
    target.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true, clientX: left() + px })),
  );
}

async function key(name: string, init: KeyboardEventInit = {}) {
  const pressed = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
  await act(async () => stage().dispatchEvent(pressed));
  return pressed;
}

// A synthetic pointer has no id the browser can capture.
stubCapture();
function stubCapture() {
  HTMLElement.prototype.setPointerCapture = () => undefined;
  SVGElement.prototype.setPointerCapture = () => undefined;
}

test("the wheel zooms round the event under the pointer, across a break", async () => {
  await draw({ events: TWO_DAYS });
  expect(document.querySelector(".di-timeline-stage .di-timeline-break")).not.toBeNull();
  const px = lines()[5];
  const before = width();
  for (let i = 0; i < 12; i++) {
    await wheel(px, { ctrlKey: true, deltaY: -20 });
    expect(Math.min(...lines().map((x) => Math.abs(x - px))), `step ${i}`).toBeLessThan(2);
  }
  expect(width()).toBeLessThan(before / 5);
});

/** A trackpad's pinch as Safari sends it. */
async function gesture(type: string, px: number, scale: number) {
  const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { scale, clientX: left() + px });
  await act(async () => stage().dispatchEvent(event));
  return event;
}

test("Safari's trackpad pinch zooms round the event under the pointer; a finger's is left to the pointer events", async () => {
  await draw({ events: TWO_DAYS });
  const px = lines()[5];
  const before = width();
  await gesture("gesturestart", px, 1);
  for (const scale of [1.5, 3, 6, 12]) expect((await gesture("gesturechange", px, scale)).defaultPrevented).toBe(true);
  expect(width()).toBeLessThan(before / 5);
  expect(Math.min(...lines().map((x) => Math.abs(x - px)))).toBeLessThan(2);
  const zoomed = width();
  await pointer("pointerdown", px, { pointerType: "touch" });
  await gesture("gesturestart", px, 1);
  await gesture("gesturechange", px, 2);
  expect(width()).toBe(zoomed);
});

test("a pinch keeps both instants under the fingers, across a break and beside it", async () => {
  await draw({ events: TWO_DAYS });
  for (const [a, b] of [
    [1, 5],
    [4, 6],
  ]) {
    const [xa, xb] = [lines()[a], lines()[b]];
    const touch = { pointerType: "touch" };
    await pointer("pointerdown", xa, touch);
    await pointer("pointerdown", xb, { ...touch, pointerId: 2 });
    await pointer("pointermove", xb + 9, { ...touch, pointerId: 2 });
    expect(Math.min(...lines().map((x) => Math.abs(x - xa)))).toBeLessThan(2);
    expect(Math.min(...lines().map((x) => Math.abs(x - xb - 9)))).toBeLessThan(2);
    await pointer("pointerup", xb, { ...touch, pointerId: 2 });
    await pointer("pointerup", xa, touch);
    await key("0");
  }
});

test("two fingers that start together zoom from where they are apart", async () => {
  await draw({ events: TWO_DAYS, axis: "continuous", start: { start: 0, end: 20 * HOUR } });
  const touch = { pointerType: "touch" };
  const [x, before] = [100, width()];
  await pointer("pointerdown", x, touch);
  await pointer("pointerdown", x - 2, { ...touch, pointerId: 2 });
  await pointer("pointermove", x + 20, { ...touch, pointerId: 2 });
  expect(width()).toBe(before);
  await pointer("pointermove", x + 40, { ...touch, pointerId: 2 });
  expect(before / width()).toBeCloseTo(2, 1);
});

test("a finger that pans keeps the event under it, also across a break", async () => {
  await draw({ events: TWO_DAYS });
  await wheel(lines()[5], { ctrlKey: true, deltaY: -30 });
  const x = lines()[lines().length - 3];
  const touch = { pointerType: "touch" };
  await pointer("pointerdown", x, touch);
  for (let by = 10; by <= 60; by += 10) await pointer("pointermove", x + by, touch);
  // The first ten pixels tell a pan from a scroll.
  expect(Math.min(...lines().map((l) => Math.abs(l - x - 50)))).toBeLessThan(2);
});

test("the zoom button and the + key look closer at activity, never at an empty break", async () => {
  await draw({ events: TWO_DAYS });
  for (let i = 0; i < 4; i++) {
    await key("+");
    expect(lines().filter((x) => x >= 0 && x <= PLOT).length, `step ${i}`).toBeGreaterThan(0);
  }
});

test("a mouse wheel with Shift pans whether the system sends it down or sideways", async () => {
  await draw({ events: TWO_DAYS, axis: "continuous", start: { start: 0, end: 20 * HOUR } });
  await wheel(100, { shiftKey: true, deltaY: 60 });
  expect(navigation.view.start).toBeCloseTo(2 * HOUR, -2);
  await wheel(100, { shiftKey: true, deltaX: 60, deltaY: 0 });
  expect(navigation.view.start).toBeCloseTo(4 * HOUR, -2);
});

test("keys with Ctrl, Cmd or Alt stay the browser's", async () => {
  await draw({ events: TWO_DAYS, start: { start: 0, end: 20 * HOUR } });
  const before = navigation.view;
  expect((await key("+", { ctrlKey: true })).defaultPrevented).toBe(false);
  expect((await key("0", { metaKey: true })).defaultPrevented).toBe(false);
  expect((await key("ArrowLeft", { altKey: true })).defaultPrevented).toBe(false);
  expect(navigation.view).toEqual(before);
  expect((await key("+")).defaultPrevented).toBe(true);
});

test("a double click zooms out on empty plot, not on an event or a lane's name", async () => {
  const onEventPick = vi.fn();
  const start = { start: 0, end: 13 * HOUR };
  await draw({ events: TWO_DAYS, start, onEventPick });
  await doubleClick(lines()[1]);
  expect(onEventPick).toHaveBeenCalledTimes(2);
  expect(width()).toBe(13 * HOUR);
  await doubleClick((lines()[1] + lines()[2]) / 2);
  expect(width()).toBeGreaterThan(20 * HOUR);
});

test("a double click on a lane's name leaves the view alone", async () => {
  const lanes = [{ id: "x", label: "Intake" }];
  const events = TWO_DAYS.map((e) => ({ ...e, lane: "x" }));
  await draw({ events, lanes, onLanePick: vi.fn(), start: { start: 0, end: 13 * HOUR } });
  await doubleClick(10, document.querySelector("button.di-timeline-lane-name")!);
  expect(width()).toBe(13 * HOUR);
});

test("nothing is picked under the loading veil", async () => {
  const onEventPick = vi.fn();
  await draw({ events: TWO_DAYS, loading: true, onEventPick });
  await press(lines()[1]);
  expect(onEventPick).not.toHaveBeenCalled();
});

test("in lanes the row under the pointer decides, and an event without a drawn lane is not there", async () => {
  const onEventPick = vi.fn();
  const lanes = [
    { id: "x", label: "Intake" },
    { id: "y", label: "Checks" },
  ];
  const events = [event("first", 2 * HOUR, "x"), event("second", 2 * HOUR, "y"), event("nowhere", 6 * HOUR, "z")];
  await draw({ bounds: { start: 0, end: 10 * HOUR }, axis: "continuous", events, lanes, onEventPick });
  const top = stage().getBoundingClientRect().top;
  const at = async (px: number, y: number) => {
    await pointer("pointerdown", px, { clientY: top + y });
    await pointer("pointerup", px, { clientY: top + y });
  };
  await at(120, 20);
  await at(120, 34 + 20);
  await at(360, 20);
  expect(onEventPick.mock.calls.map(([e]) => (e as TimelineEvent).id)).toEqual(["first", "second"]);
});

test("a drag beside the plot, in the score's scale, does not zoom", async () => {
  const score = { label: "Score", points: [{ at: 0, value: 40 }], max: 100 };
  await draw({ events: TWO_DAYS, score });
  const plot = document.querySelector(".di-timeline-overview")!.getBoundingClientRect().width;
  const before = navigation.view;
  await pointer("pointerdown", plot + 3);
  await pointer("pointermove", plot + 14);
  await pointer("pointermove", plot + 20);
  await pointer("pointerup", plot + 20);
  expect(navigation.view).toEqual(before);
});

test("nothing is drawn beside the plot: bars and cells wider than the view, the active event, the comparison", async () => {
  const wide: TimelineBar[] = [{ start: -10 * HOUR, end: 30 * HOUR, counts: { a: 4 } }];
  const start = { start: 0, end: 10 * HOUR };
  await draw({ bars: wide, start, axis: "continuous" });
  // A pixel of air parts a bar from the next.
  expect(extent(".di-timeline-stage .di-timeline-fill")).toEqual({ from: 0, to: PLOT - 1 });
  await act(async () => root!.unmount());
  document.body.replaceChildren();

  const lanes = [{ id: "x", label: "Intake", cells: [{ start: -10 * HOUR, end: 30 * HOUR, count: 2, series: "a" }] }];
  await draw({ lanes, start, axis: "continuous" });
  expect(extent(".di-timeline-lanes .di-timeline-fill")).toEqual({ from: 0, to: PLOT });
  await act(async () => root!.unmount());
  document.body.replaceChildren();

  const compare = { at: 90 * HOUR, value: 30, label: "before" };
  const score = { label: "Score", points: [{ at: 0, value: 40 }], max: 100, compare };
  await draw({ events: TWO_DAYS, activeEventId: "e144", start, axis: "continuous", score });
  expect(document.querySelector(".di-timeline-active")).toBeNull();
  expect(document.querySelector(".di-timeline-compare-line")).toBeNull();
});

test("the score holds its last value to the plot's end and starts at the value in force", async () => {
  const path = () => document.querySelector(".di-timeline-score-line")?.getAttribute("d");
  const score = (points: { at: number; value: number }[]) => ({ label: "Score", points, max: 100 });
  const start = { start: 0, end: 10 * HOUR };
  await draw({ start, axis: "continuous", score: score([{ at: 0, value: 40 }]) });
  expect(extent(".di-timeline-score-line").to).toBeGreaterThan(500);
  await act(async () => root!.unmount());
  document.body.replaceChildren();

  const climb = [-3, -2, -1].map((h, i) => ({ at: h * HOUR, value: 10 + 40 * i }));
  await draw({ start, axis: "continuous", score: score(climb) });
  // One level line: no stroke over the values that lie before the view.
  expect(path()).not.toContain("V");
  expect(extent(".di-timeline-score-line").to).toBeGreaterThan(500);
});

test("the score's scale values keep a line apart", async () => {
  const score = { label: "Score", points: [{ at: 0, value: 40 }], max: 100, warn: 90, danger: 100 };
  await draw({ events: TWO_DAYS, score });
  const ticks = [...document.querySelectorAll(".di-timeline-score-tick")].map((el) => el.textContent);
  expect(ticks).toEqual(["100"]);
});

test("a lane's bucket with nothing in it is not drawn", async () => {
  const cells = [{ start: 0, end: HOUR, count: 0, series: "a" }];
  await draw({ lanes: [{ id: "x", label: "Intake", cells }] });
  expect(document.querySelector(".di-timeline-lanes .di-timeline-fill")).toBeNull();
});

test("a narrow brush is moved by its middle and resized from outside it", async () => {
  await draw({ events: TWO_DAYS, axis: "continuous", start: { start: 70 * HOUR, end: 71 * HOUR } });
  const overview = document.querySelector(".di-timeline-overview")!;
  const middle = ((70.5 + 3) / 150) * PLOT;
  await pointer("pointerdown", middle, {}, overview);
  await pointer("pointermove", middle + 40, {}, overview);
  await pointer("pointerup", middle + 40, {}, overview);
  expect(width()).toBeCloseTo(HOUR, -2);
  expect(navigation.view.start).toBeCloseTo(80 * HOUR, -2);
  const brush = document.querySelector(".di-timeline-brush")!.getBoundingClientRect();
  const end = brush.right - left() + 5;
  await pointer("pointerdown", end, {}, overview);
  await pointer("pointermove", end + 40, {}, overview);
  await pointer("pointerup", end + 40, {}, overview);
  expect(navigation.view.start).toBeCloseTo(80 * HOUR, -2);
  expect(width()).toBeCloseTo(11 * HOUR, -2);
});

test("a handle dragged past the record's edge leaves the other end where it was", async () => {
  await draw({ events: TWO_DAYS, axis: "continuous", start: { start: 20 * HOUR, end: 90 * HOUR } });
  const overview = document.querySelector(".di-timeline-overview")!;
  const handle = (23 / 150) * PLOT + 6;
  await pointer("pointerdown", handle, {}, overview);
  await pointer("pointermove", 0, {}, overview);
  await pointer("pointerup", 0, {}, overview);
  expect(navigation.view.start).toBe(RECORD.start);
  expect(navigation.view.end).toBeCloseTo(90 * HOUR, -2);
});
