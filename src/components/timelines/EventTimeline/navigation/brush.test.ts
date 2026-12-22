import { expect, test } from "vitest";
import { brokenScaleOf } from "../../scale";
import { brushOf } from "./brush";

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
