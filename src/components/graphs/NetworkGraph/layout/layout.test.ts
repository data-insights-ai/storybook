import { describe, expect, test } from "vitest";
import { drawnEdges, radiiOf, widthsOf, type NetworkGraphEdge, type NetworkGraphNode } from "./graph";
import { boundsOf, layoutGraph, layoutKey, seeded } from "./layout";

const nodes: NetworkGraphNode[] = [
  { id: "fw", label: "fw-core", kind: "gateway" },
  { id: "inside", label: "inside", kind: "group", weight: 40 },
  { id: "dmz", label: "dmz", kind: "group", weight: 10 },
  { id: "outside", label: "outside", kind: "external" },
  ...Array.from({ length: 30 }, (_, i) => ({ id: `h${i}`, label: `10.20.1.${i}`, kind: "host" as const })),
];
const edges: NetworkGraphEdge[] = [
  { id: "e1", source: "fw", target: "inside", weight: 900 },
  { id: "e2", source: "fw", target: "dmz", weight: 40 },
  { id: "e3", source: "fw", target: "outside", weight: 3 },
  ...Array.from({ length: 30 }, (_, i) => ({ id: `eh${i}`, source: "inside", target: `h${i}` })),
];

describe("layoutGraph", () => {
  test("lays the same graph out the same way every time", () => {
    const first = layoutGraph(nodes, edges);
    const second = layoutGraph(structuredClone(nodes), structuredClone(edges));
    expect([...second]).toEqual([...first]);
  });

  test("places every node at a finite point, apart from the others", () => {
    const placed = layoutGraph(nodes, edges);
    expect(placed.size).toBe(nodes.length);
    const points = [...placed.values()];
    for (const point of points) {
      expect(Number.isFinite(point.x) && Number.isFinite(point.y)).toBe(true);
    }
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        expect(Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y)).toBeGreaterThan(points[i].r);
      }
    }
  });

  test("keeps the gateway near the centre of what surrounds it", () => {
    const placed = layoutGraph(nodes, edges);
    const box = boundsOf(placed.values());
    const fw = placed.get("fw")!;
    const span = Math.max(box.right - box.left, box.bottom - box.top);
    expect(Math.hypot(fw.x - (box.left + box.right) / 2, fw.y - (box.top + box.bottom) / 2)).toBeLessThan(span / 3);
  });

  test("skips an edge to a node that is not drawn", () => {
    const stray: NetworkGraphEdge = { id: "x", source: "fw", target: "gone" };
    expect(drawnEdges(nodes, [...edges, stray])).toHaveLength(edges.length);
    expect(() => layoutGraph(nodes, [...edges, stray])).not.toThrow();
  });
});

describe("sizes", () => {
  test("grows a node's area with its weight, within its kind", () => {
    const radii = radiiOf(nodes);
    expect(radii.get("inside")).toBe(40);
    expect(radii.get("dmz")).toBeCloseTo(18 + 22 * 0.5);
    expect(radii.get("h0")).toBe(5);
  });

  test("widens an edge on a log scale", () => {
    const widths = widthsOf(edges);
    expect(widths.get("e1")).toBe(5);
    expect(widths.get("eh0")).toBe(1);
    expect(widths.get("e2")!).toBeGreaterThan(widths.get("e3")!);
  });
});

test("the seeded source repeats and stays in [0, 1)", () => {
  const a = seeded(7);
  const b = seeded(7);
  const draws = Array.from({ length: 100 }, () => a());
  expect(draws).toEqual(Array.from({ length: 100 }, () => b()));
  expect(draws.every((v) => v >= 0 && v < 1)).toBe(true);
});

test("the layout key ignores what does not move a node", () => {
  const relabelled = nodes.map((node) => ({ ...node, label: node.label + "!", marked: true }));
  expect(layoutKey(relabelled, edges)).toBe(layoutKey(nodes, edges));
  expect(layoutKey(nodes, edges.slice(1))).not.toBe(layoutKey(nodes, edges));
});
