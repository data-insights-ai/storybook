import { expect, test } from "vitest";
import type { NetworkGraphNode } from "../../layout/graph";
import { overlaps, sizeOf, type Drawn } from "./boxes";
import { dangerMarkAt, edgeLabelAt } from "./edgePlaces";
import { insist, placeLabels } from "./placeLabels";

const node = (id: string, more: Partial<NetworkGraphNode> = {}): NetworkGraphNode => ({
  id,
  label: id,
  detail: "fw · inside",
  kind: "group",
  ...more,
});
const sceneOf = (nodes: NetworkGraphNode[], drawn: Drawn) => ({
  nodes,
  drawn,
  sizes: new Map(nodes.map((n) => [n.id, sizeOf(n)])),
  lines: new Map(),
});

const down = { x1: 0, y1: 20, x2: 0, y2: 280 };

test("an edge's label stands at its middle while nothing is there", () => {
  const drawn = new Map([
    ["a", { x: 0, y: 0, r: 20 }],
    ["b", { x: 0, y: 300, r: 20 }],
  ]);
  expect(edgeLabelAt("64k flows", down, [node("a"), node("b")], drawn, new Map())).toMatchObject({ x: 0, y: 141 });
});

test("an edge's label moves along the edge off a node and off a node's name, and the names stay", () => {
  // The middle lies on "between"; the place before it on the name under "between".
  const nodes = [node("a"), node("between"), node("b")];
  const drawn = new Map([
    ["a", { x: 0, y: 0, r: 20 }],
    ["between", { x: 20, y: 150, r: 20 }],
    ["b", { x: 0, y: 300, r: 20 }],
  ]);
  const scene = sceneOf(nodes, drawn);
  const before = placeLabels(scene);
  const { box, y } = edgeLabelAt("64k flows", down, nodes, drawn, before);
  expect(y).not.toBe(141);
  for (const { x, y, r } of drawn.values())
    expect(overlaps(box, { left: x - r, top: y - r, right: x + r, bottom: y + r })).toBe(false);
  expect(insist(scene, before, { reserved: box, always: [], wanted: [] })).toEqual(before);
});

test("where every place costs a name, the more important one stays", () => {
  // A short edge between two names: the upper half lies on the gateway's, the lower on the host's.
  const nodes = [node("gw", { kind: "gateway", detail: undefined }), node("host", { kind: "host", detail: undefined })];
  const drawn = new Map([
    ["gw", { x: 0, y: 0, r: 10 }],
    ["host", { x: 0, y: 80, r: 10 }],
  ]);
  const labels = new Map([
    [
      "gw",
      { place: { side: "below" as const, along: 0 }, brief: false, box: { left: -20, top: 14, right: 20, bottom: 38 } },
    ],
    [
      "host",
      { place: { side: "above" as const, along: 0 }, brief: false, box: { left: -20, top: 42, right: 20, bottom: 66 } },
    ],
  ]);
  const { box } = edgeLabelAt("64k flows", { x1: 0, y1: 10, x2: 0, y2: 70 }, nodes, drawn, labels);
  expect(overlaps(box, labels.get("gw")!.box)).toBe(false);
  expect(overlaps(box, labels.get("host")!.box)).toBe(true);
});

test("a danger mark takes the middle of its edge, or the place that covers least where a node leaves little of it", () => {
  const ends = { x1: 0, y1: 0, x2: 100, y2: 0 };
  const at = (x: number, r: number) => new Map([["a", { x, y: 0, r }]]);
  const a = [node("a", { kind: "host" })];
  expect(dangerMarkAt(ends, a, at(300, 5), new Map())).toEqual({ x: 50, y: 0 });
  expect(dangerMarkAt(ends, a, at(50, 10), new Map()).x).toBeLessThan(35);
});
