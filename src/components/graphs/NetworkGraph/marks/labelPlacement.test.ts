import { expect, test } from "vitest";
import type { NetworkGraphNode } from "../layout/graph";
import { dangerMarkAt, edgeLabelAt, labelledNodes } from "./labelPlacement";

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

const covers = (
  a: { left: number; top: number; right: number; bottom: number },
  b: { left: number; top: number; right: number; bottom: number },
) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const down = { x1: 0, y1: 20, x2: 0, y2: 280 };

test("an edge's label stands at its middle while nothing is there", () => {
  const drawn = new Map([
    ["a", { x: 0, y: 0, r: 20 }],
    ["b", { x: 0, y: 300, r: 20 }],
  ]);
  expect(edgeLabelAt("64k flows", down, [node("a", 1), node("b", 1)], drawn)).toMatchObject({ x: 0, y: 141 });
});

test("an edge's label moves along the edge off a node and off a node's name, and the names stay", () => {
  // The middle lies on "between"; the place before it on the name under "between".
  const drawn = new Map([
    ["a", { x: 0, y: 0, r: 20 }],
    ["between", { x: 20, y: 150, r: 20 }],
    ["b", { x: 0, y: 300, r: 20 }],
  ]);
  const nodes = [node("a", 1), node("between", 1), node("b", 1)];
  const before = labelledNodes(nodes, drawn);
  const { box, y } = edgeLabelAt("64k flows", down, nodes, drawn);
  expect(y).not.toBe(141);
  for (const { x, y, r } of drawn.values())
    expect(covers(box, { left: x - r, top: y - r, right: x + r, bottom: y + r })).toBe(false);
  expect(labelledNodes(nodes, drawn, undefined, undefined, box)).toEqual(before);
});

test("where every place costs a name, the gateway keeps its own", () => {
  // A short edge: the upper half lies on the gateway's name, the lower on the host's, which stands above it.
  const gateway: NetworkGraphNode = { id: "gw", label: "fw-edge", kind: "gateway" };
  const host: NetworkGraphNode = { id: "h", label: "host-0148", kind: "host" };
  const drawn = new Map([
    ["gw", { x: 0, y: 0, r: 10 }],
    ["h", { x: 0, y: 80, r: 10 }],
    ["under", { x: 0, y: 105, r: 10 }],
  ]);
  const nodes = [gateway, host];
  expect(labelledNodes(nodes, drawn)).toEqual(
    new Map([
      ["gw", "below"],
      ["h", "above"],
    ]),
  );
  const { box } = edgeLabelAt("64k flows", { x1: 0, y1: 10, x2: 0, y2: 70 }, nodes, drawn);
  const after = labelledNodes(nodes, drawn, undefined, undefined, box);
  expect(after.get("gw")).toBe("below");
  expect(after.has("h")).toBe(false);
});

test("a node's label keeps off the room reserved for the edge's", () => {
  const drawn = new Map([["a", { x: 0, y: 0, r: 20 }]]);
  const reserved = { left: -30, top: 30, right: 30, bottom: 50 };
  expect(labelledNodes([node("a", 1)], drawn, undefined, undefined, reserved).get("a")).toBe("above");
});

test("a danger mark takes the middle of its edge, or the place that covers least where a node leaves little of it", () => {
  const ends = { x1: 0, y1: 0, x2: 100, y2: 0 };
  const at = (x: number, r: number) => new Map([["a", { x, y: 0, r }]]);
  const a = [{ id: "a", label: "a", kind: "host" as const }];
  expect(dangerMarkAt(ends, a, at(300, 5), new Map())).toEqual({ x: 50, y: 0 });
  expect(dangerMarkAt(ends, a, at(50, 10), new Map()).x).toBeLessThan(35);
});
