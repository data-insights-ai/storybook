import { expect, test } from "vitest";
import type { NetworkGraphNode } from "../layout/graph";
import { labelledNodes } from "./labelPlacement";

const node = (id: string, weight: number): NetworkGraphNode => ({
  id,
  label: id,
  detail: "fw · inside",
  kind: "group",
  weight,
});

test("a label whose room below holds another node stands above its node", () => {
  const drawn = new Map([
    ["upper", { x: 0, y: 0, r: 20 }],
    ["lower", { x: 0, y: 60, r: 20 }],
  ]);
  const sides = labelledNodes([node("upper", 2), node("lower", 1)], drawn);
  expect(sides.get("upper")).toBe("above");
  expect(sides.get("lower")).toBe("below");
});

test("a label covers no other node", () => {
  const drawn = new Map([
    ["a", { x: 0, y: 0, r: 20 }],
    ["under", { x: 0, y: 40, r: 10 }],
    ["over", { x: 0, y: -40, r: 10 }],
  ]);
  expect(labelledNodes([node("a", 9), node("under", 1), node("over", 1)], drawn).has("a")).toBe(false);
});
