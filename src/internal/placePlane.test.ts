import { describe, expect, test } from "vitest";
import { placePlane } from "./placePlane";

const viewport = { width: 1280, height: 720 };
const bounds = { left: 8, right: 1272 };
const at = (top: number, height = 32) => ({ top, bottom: top + height, left: 600, right: 640 });

describe("placePlane", () => {
  test("opens below when it fits there, whole", () => {
    const place = placePlane(at(100), { width: 200, height: 300 }, viewport, { align: "end", beside: false, bounds });
    expect(place).toMatchObject({ direction: "down", top: 136, left: 440, maxHeight: null });
  });

  test("opens above when only that has room", () => {
    const place = placePlane(at(600), { width: 200, height: 300 }, viewport, { align: "start", beside: false, bounds });
    expect(place).toMatchObject({ direction: "up", top: 296, left: 600, maxHeight: null });
  });

  test("fits neither way: opens where there is more room, limited to it", () => {
    const place = placePlane(at(120), { width: 200, height: 900 }, viewport, { align: "end", beside: false, bounds });
    expect(place.direction).toBe("down");
    expect(place.maxHeight).toBe(720 - 8 - 152 - 4);
    expect(place.top + place.maxHeight!).toBeLessThanOrEqual(712);
    const low = placePlane(at(560), { width: 200, height: 900 }, viewport, { align: "end", beside: false, bounds });
    expect(low.direction).toBe("up");
    expect(low.top).toBe(8);
  });

  test("a submenu without room after its item opens before it", () => {
    const item = { top: 100, bottom: 132, left: 1000, right: 1200 };
    const place = placePlane(item, { width: 200, height: 100 }, viewport, { align: "start", beside: true, bounds });
    expect(place).toMatchObject({ direction: "right", left: 796, top: 100 });
  });
});
