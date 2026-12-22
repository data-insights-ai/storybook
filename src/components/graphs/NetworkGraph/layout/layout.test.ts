import { describe, expect, test } from "vitest";
import { drawnEdges, radiiOf, widthsOf, type NetworkGraphEdge, type NetworkGraphNode } from "./graph";
import { layoutGraph, layoutKey, seeded } from "./layout";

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

  test("keeps each gateway among its own groups, apart from another gateway's", () => {
    const two: NetworkGraphNode[] = [
      { id: "a", label: "fw-a", kind: "gateway" },
      { id: "b", label: "fw-b", kind: "gateway" },
      ...["a1", "a2", "a3", "b1", "b2", "b3"].map((id) => ({ id, label: id, kind: "group" as const })),
    ];
    const links: NetworkGraphEdge[] = ["a1", "a2", "a3", "b1", "b2", "b3"].map((id) => ({
      id,
      source: id[0]!,
      target: id,
    }));
    const placed = layoutGraph(two, links);
    const at = (id: string) => placed.get(id)!;
    const gap = (p: string, q: string) => Math.hypot(at(p).x - at(q).x, at(p).y - at(q).y);
    for (const own of ["a1", "a2", "a3"]) expect(gap(own, "a")).toBeLessThan(gap(own, "b"));
    for (const own of ["b1", "b2", "b3"]) expect(gap(own, "b")).toBeLessThan(gap(own, "a"));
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

test("neither the key nor the places follow a weight, a name or the order", () => {
  const relabelled = nodes.map((node) => ({ ...node, label: node.label + "!", marked: true, weight: 7 })).reverse();
  const reversed = [...edges].reverse();
  expect(layoutKey(relabelled, reversed)).toBe(layoutKey(nodes, edges));
  const placed = layoutGraph(nodes, edges);
  for (const [id, { x, y }] of layoutGraph(relabelled, reversed)) expect(placed.get(id)).toMatchObject({ x, y });
  expect(layoutKey(nodes, edges.slice(1))).not.toBe(layoutKey(nodes, edges));
});
