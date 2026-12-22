import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { act, useLayoutEffect } from "react";
import { useTimelineView, type TimelineNavigation } from "./useTimelineView";
import type { TimelineSpan } from "../../types";

const whole = { start: 0, end: 100_000 };
const near = { start: 20_000, end: 40_000 };
let root: Root;
let nav: TimelineNavigation;
const onSettle = vi.fn();

function Probe({ bounds, selected }: { bounds: TimelineSpan; selected: TimelineSpan | null }) {
  const current = useTimelineView({ bounds, selected, onSettle });
  useLayoutEffect(() => {
    nav = current;
  });
  return null;
}
const render = (bounds: TimelineSpan, selected: TimelineSpan | null = null) =>
  act(async () => root.render(<Probe bounds={bounds} selected={selected} />));

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  onSettle.mockClear();
  root = createRoot(document.createElement("div"));
  await render(whole);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.useRealTimers();
});

test("a record that grows keeps the view the reader is in, and reports it once it rests", async () => {
  await act(async () => nav.change(near, true));
  for (let i = 1; i <= 5; i++) {
    await act(async () => vi.advanceTimersByTime(100));
    await render({ start: 0, end: 100_000 + i * 1_000 });
  }
  expect(nav.view).toEqual(near);
  await act(async () => vi.advanceTimersByTime(200));
  expect(onSettle).toHaveBeenCalledExactlyOnceWith(near);
});

test("a reader who sees everything keeps seeing everything, with nothing to go back to", async () => {
  await render({ start: 0, end: 120_000 });
  await render({ start: 0, end: 140_000 });
  expect(nav.view).toEqual({ start: 0, end: 140_000 });
  expect(nav.canGoBack).toBe(false);
});

test("the view follows a new selection, and Back returns from it", async () => {
  await render(whole, near);
  expect(nav.view).toEqual(near);
  expect(nav.canGoBack).toBe(true);
  await act(async () => nav.back());
  expect(nav.view).toEqual(whole);
});

test("a move that changes nothing is no step back", async () => {
  await act(async () => nav.change({ start: -5_000, end: 95_000 }, true));
  expect(nav.view).toEqual(whole);
  expect(nav.canGoBack).toBe(false);
  await act(async () => nav.change(near, true));
  await act(async () => nav.change(near, true));
  await act(async () => nav.back());
  expect(nav.view).toEqual(whole);
});
