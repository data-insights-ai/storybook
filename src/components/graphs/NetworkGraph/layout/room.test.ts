import { expect, test } from "vitest";
import { fitView } from "../../view";
import type { NetworkGraphEdge, NetworkGraphNode } from "./graph";
import { boundsOf, layoutGraph } from "./layout";
import { withRoom } from "./room";

const nodes: NetworkGraphNode[] = [
  { id: "gw", label: "gw", kind: "gateway" },
  ...Array.from({ length: 9 }, (_, i) => ({ id: `g${i}`, label: `g${i}`, kind: "group" as const })),
];
const edges: NetworkGraphEdge[] = nodes.slice(1).map((n) => ({ id: n.id, source: "gw", target: n.id }));
const layout = layoutGraph(nodes, edges);

test.each([
  [340, 520],
  [720, 520],
  [1100, 520],
])("in a frame of %i by %i the drawing stays in the room it had and is no smaller", (width, height) => {
  const placed = withRoom(layout, width, height);
  const view = fitView(boundsOf(placed.values()), width, height);
  expect(view.k).toBeGreaterThanOrEqual(fitView(boundsOf(layout.values()), width, height).k - 1e-9);
  for (const { x, y } of placed.values()) {
    expect(x * view.k + view.x).toBeGreaterThan(0);
    expect(x * view.k + view.x).toBeLessThan(width);
    expect(y * view.k + view.y).toBeGreaterThan(0);
    expect(y * view.k + view.y).toBeLessThan(height);
  }
  expect([...withRoom(layout, width, height)]).toEqual([...placed]);
});

test("each node of a small graph has the room of a name under it", () => {
  const placed = withRoom(layout, 900, 520);
  const { k } = fitView(boundsOf(placed.values()), 900, 520);
  const at = [...placed.values()].map(({ x, y, r }) => ({ x: x * k, y: y * k, r: r * Math.min(1, k) }));
  for (const a of at)
    for (const b of at) {
      if (a === b || a.y > b.y) continue;
      const beside = Math.abs(a.x - b.x) > 118;
      const under = b.y - a.y > a.r + 36 + b.r;
      expect(beside || under).toBe(true);
    }
});

test("on a phone too full for every name no two nodes come to lie on each other", () => {
  const many = Array.from({ length: 24 }, (_, i): NetworkGraphNode => ({ id: `g${i}`, label: "", kind: "group" }));
  const joined = many.slice(1).map((n, i): NetworkGraphEdge => ({ id: n.id, source: `g${i % 4}`, target: n.id }));
  const placed = withRoom(layoutGraph(many, joined), 340, 520);
  const { k } = fitView(boundsOf(placed.values()), 340, 520);
  const at = [...placed.values()].map(({ x, y, r }) => ({ x: x * k, y: y * k, r: r * Math.min(1, k) }));
  for (const [i, a] of at.entries())
    for (const b of at.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r);
});

test("a large graph is only drawn out, not rearranged", () => {
  const many = new Map(Array.from({ length: 80 }, (_, i) => [`h${i}`, { x: i % 8, y: i * 10, r: 12, usual: 8 }]));
  const placed = [...withRoom(many, 1100, 520).values()];
  const ratio = placed[1].x / 1;
  expect(ratio).toBeGreaterThan(1);
  placed.forEach(({ x, y }, i) => {
    expect(x).toBeCloseTo((i % 8) * ratio);
    expect(y).toBeCloseTo(i * 10);
  });
});
