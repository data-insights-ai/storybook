import { expect, test } from "vitest";
import { nextInDirection } from "./direction";
import { fitView, MAX_ZOOM, zoomAt } from "./viewport";

test("fitting centres the layout and shrinks a large one into the frame", () => {
  const view = fitView({ left: -1000, top: -500, right: 1000, bottom: 500 }, 800, 520);
  expect(view.k).toBeLessThan(1);
  expect(view.x).toBeCloseTo(400);
  expect(-1000 * view.k + view.x).toBeGreaterThanOrEqual(0);
  expect(1000 * view.k + view.x).toBeLessThanOrEqual(800);
});

test("fitting spreads a small layout at most to twice its size", () => {
  expect(fitView({ left: -10, top: -10, right: 10, bottom: 10 }, 800, 520).k).toBe(2);
});

test("zooming keeps the point under the pointer and stops at the limit", () => {
  const view = { k: 1, x: 40, y: 20 };
  const zoomed = zoomAt(view, 2, 300, 200);
  expect((300 - view.x) / view.k).toBeCloseTo((300 - zoomed.x) / zoomed.k);
  expect((200 - view.y) / view.k).toBeCloseTo((200 - zoomed.y) / zoomed.k);
  expect(zoomAt(view, 100, 0, 0).k).toBe(MAX_ZOOM);
});

test("an arrow moves to the nearest node that way, or nowhere", () => {
  const points = new Map([
    ["a", { x: 0, y: 0 }],
    ["right", { x: 100, y: 10 }],
    ["far", { x: 300, y: 0 }],
    ["below", { x: 0, y: 80 }],
  ]);
  expect(nextInDirection("a", "right", points)).toBe("right");
  expect(nextInDirection("a", "down", points)).toBe("below");
  expect(nextInDirection("a", "left", points)).toBeNull();
});

test("a phone's frame keeps a share of its width round the layout, not the desk's fixed room", () => {
  const box = { left: -500, top: -100, right: 500, bottom: 100 };
  expect(fitView(box, 340, 1000).k).toBeCloseTo((340 - 2 * 340 * 0.08) / 1000);
  expect(fitView(box, 1200, 1000).k).toBeCloseTo((1200 - 2 * 72) / 1000);
});

test("a fit with a least zoom shows the top of a layout still too tall, centred across", () => {
  const view = fitView({ left: -150, top: 0, right: 150, bottom: 3000 }, 800, 520, { maxFit: 1, minFit: 0.75 });
  expect(view.k).toBe(0.75);
  expect(view.y).toBe(44);
  expect(view.x).toBe(400);
});
