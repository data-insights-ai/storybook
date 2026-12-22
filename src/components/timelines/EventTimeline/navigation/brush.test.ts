import { expect, test } from "vitest";
import { brokenScaleOf } from "../../scale";
import { brushOf, gripAt } from "./brush";

const HOUR = 3_600_000;

test("the whole record in view covers the strip exactly, whatever a broken scale rounds to", () => {
  const whole = { start: 0, end: 132 * HOUR };
  const gaps = [{ start: 6.1 * HOUR, end: 125.3 * HOUR }];
  let past = 0;
  for (let px = 300; px < 1300; px++) {
    const scale = brokenScaleOf(whole, px, gaps);
    if (scale.x(whole.end) > px) past++;
    const { left, right, width } = brushOf(scale, whole, px);
    expect(left, `${px}px`).toBeGreaterThanOrEqual(0);
    expect(width, `${px}px`).toBeLessThanOrEqual(px);
    expect(right, `${px}px`).toBeLessThanOrEqual(px);
  }
  // The rounding this guards against does occur.
  expect(past).toBeGreaterThan(0);
});

test("a view of seconds in days keeps a brush wide enough to grab, inside the strip", () => {
  const scale = brokenScaleOf({ start: 0, end: 100 * HOUR }, 500, []);
  expect(brushOf(scale, { start: 0, end: 2_000 }, 500)).toMatchObject({ left: 0, width: 6 });
  expect(brushOf(scale, { start: 100 * HOUR - 2_000, end: 100 * HOUR }, 500)).toMatchObject({ left: 494, right: 500 });
});

test("a brush too narrow for its handles is moved by its middle and resized from beside it", () => {
  const narrow = { left: 300, right: 306, width: 6 };
  expect([290, 295, 301, 305, 311, 320].map((x) => gripAt(x, narrow))).toEqual([
    "new",
    "start",
    "move",
    "move",
    "end",
    "new",
  ]);
  const wide = { left: 300, right: 400, width: 100 };
  expect([290, 295, 304, 350, 395, 405, 410].map((x) => gripAt(x, wide))).toEqual([
    "new",
    "start",
    "start",
    "move",
    "end",
    "end",
    "new",
  ]);
});
