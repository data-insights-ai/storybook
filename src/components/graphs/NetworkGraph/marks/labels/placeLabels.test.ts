import { expect, test } from "vitest";
import type { NetworkGraphNode } from "../../layout/graph";
import { lengthIn, overlaps, sizeOf, touches, shapesOf, type Drawn, type Line } from "./boxes";
import { insist, placeLabels, type Scene } from "./placeLabels";
import { placeAtHome } from "./useNodeLabels";

const node = (id: string, more: Partial<NetworkGraphNode> = {}): NetworkGraphNode => ({
  id,
  label: id,
  detail: "fw · inside",
  kind: "group",
  ...more,
});

const scene = (nodes: NetworkGraphNode[], at: Record<string, [number, number, number]>, lines: Line[] = []): Scene => ({
  nodes,
  drawn: new Map(Object.entries(at).map(([id, [x, y, r]]) => [id, { x, y, r }])),
  sizes: new Map(nodes.map((n) => [n.id, sizeOf(n)])),
  lines: new Map(lines.map((line, i) => [String(i), line])),
});

/** Nothing covers anything: no label another one, none a node. */
function expectClear({ nodes, drawn }: Scene, labels: ReturnType<typeof placeLabels>) {
  const all = [...labels];
  const shapes = nodes.flatMap((n) => shapesOf(n, drawn.get(n.id)!));
  const covering = all.filter(
    ([id, { box }]) =>
      all.some(([other, label]) => other !== id && overlaps(box, label.box)) ||
      shapes.some((shape) => touches(box, shape)),
  );
  expect(covering.map(([id]) => id)).toEqual([]);
}

test("a label stands under its node, or beside or over it when that room is taken", () => {
  const free = scene([node("a")], { a: [0, 0, 20] });
  expect(placeLabels(free).get("a")!.place).toEqual({ side: "below", along: 0 });
  const taken = scene([node("a"), node("b"), node("c")], { a: [0, 0, 20], b: [0, 50, 20], c: [0, -50, 20] });
  const labels = placeLabels(taken);
  expect(labels.get("a")!.place.side).toMatch(/right|left/);
  expect(labels.size).toBe(3);
  expectClear(taken, labels);
});

test("a label stands on no line while another place is free", () => {
  const down = { x1: 0, y1: 20, x2: 0, y2: 300 };
  const labels = placeLabels(scene([node("a")], { a: [0, 0, 20] }, [down]));
  expect(lengthIn(labels.get("a")!.box, down)).toBe(0);
});

test("a less important label stands aside where the other one would lie on a line", () => {
  // The gateway takes the place under it first, the only one of the group's that no line crosses.
  const lines = [
    { x1: 100, y1: 0, x2: 100, y2: -200 },
    { x1: 100, y1: 0, x2: 300, y2: 0 },
    { x1: 100, y1: 0, x2: 300, y2: -100 },
    { x1: 100, y1: 0, x2: 0, y2: -200 },
  ];
  const map = scene(
    [node("gateway", { kind: "gateway" }), node("group")],
    { gateway: [10, 0, 10], group: [100, 0, 10] },
    lines,
  );
  const labels = placeLabels(map);
  expectClear(map, labels);
  for (const { box } of labels.values()) for (const line of lines) expect(lengthIn(box, line)).toBe(0);
});

test("a label is not cut at the frame's edge, however long its name", () => {
  const long = [
    node("a", { label: "Production network north west" }),
    node("b", { label: "Remote access of partners" }),
  ];
  const frame = { left: 0, top: 0, right: 340, bottom: 200 };
  const labels = placeLabels({ ...scene(long, { a: [24, 170, 20], b: [316, 30, 20] }), frame });
  expect(labels.size).toBe(2);
  for (const { box } of labels.values()) {
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(340);
    expect(box.bottom).toBeLessThanOrEqual(200);
  }
});

test("where the detail has no room the name stands alone", () => {
  // Between two rows of nodes 26px apart only one line fits.
  const wall = (y: number) =>
    Array.from({ length: 21 }, (_, i): [string, [number, number, number]] => [`${y}/${i}`, [(i - 10) * 20, y, 10]]);
  const walls = Object.fromEntries([...wall(-36), ...wall(44)]);
  const nodes = [
    node("a", { detail: "14 networks", tone: "danger" }),
    ...Object.keys(walls).map((id) => node(id, { label: "", kind: "host" })),
  ];
  const label = placeLabels(scene(nodes, { a: [0, 0, 8], ...walls })).get("a")!;
  expect(label.brief).toBe(true);
});

/** Hosts in rows 40px apart, a gateway first among them and a large group last. */
const crowd = (n: number) => {
  const kindOf = (i: number) => (i === 0 ? "gateway" : i === n - 1 ? "group" : "host");
  const nodes = Array.from({ length: n }, (_, i) =>
    node(`n${i}`, { kind: kindOf(i), weight: i === n - 1 ? 90 : 1, label: `10.20.10.${i}` }),
  );
  const at = nodes.map((x, i): [string, [number, number, number]] => [
    x.id,
    [(i % 20) * 24, Math.floor(i / 20) * 40, i === n - 1 ? 11 : 5],
  ]);
  return scene(nodes, Object.fromEntries(at));
};

test("in a crowd names give way, a gateway's and a large group's last", () => {
  const packed = crowd(400);
  const labels = placeLabels(packed);
  expect(labels.size).toBeLessThan(200);
  expect(labels.has("n0")).toBe(true);
  expect(labels.has("n399")).toBe(true);
  expectClear(packed, labels);
});

test("a gateway shut in by hosts has its name over the fewest of them, never over another node", () => {
  const ring = (r: number, count: number) =>
    Array.from({ length: count }, (_, i): [string, [number, number, number]] => {
      const turn = (2 * Math.PI * i) / count;
      return [`${r}/${i}`, [Math.cos(turn) * r, Math.sin(turn) * r, 5]];
    });
  const hosts = [...ring(28, 14), ...ring(44, 22), ...ring(60, 30), ...ring(76, 40)];
  const packed = scene(
    [node("gw", { kind: "gateway" }), ...hosts.map(([id]) => node(id, { kind: "host" }))],
    Object.fromEntries([["gw", [0, 0, 10]], ...hosts]),
  );
  expect(placeLabels(packed).get("gw")).toMatchObject({ brief: true, overHosts: true });
  const groups = { ...packed, nodes: packed.nodes.map((n) => (n.id === "gw" ? n : { ...n, kind: "group" as const })) };
  expect(placeLabels(groups).has("gw")).toBe(false);
});

test("the same nodes in another order have their labels in the same places", () => {
  const one = crowd(60);
  const other = { ...one, nodes: [...one.nodes].reverse() };
  expect([...placeLabels(other)]).toEqual([...placeLabels(one)]);
});

test("the labels of another zoom keep their places while these are free", () => {
  const nodes = [node("a"), node("b")];
  const near = scene(nodes, { a: [0, 0, 20], b: [0, 50, 20] });
  const far = scene(nodes, { a: [0, 0, 20], b: [0, 500, 20] });
  const before = placeLabels(near);
  expect(before.get("a")!.place).not.toEqual(placeLabels(far).get("a")!.place);
  expect(placeLabels(far, before).get("a")!.place).toEqual(before.get("a")!.place);
});

test("a weight or a count that changes a little moves no label to another place", () => {
  const usual = { a: [0, 0, 29], b: [60, 45, 29], c: [-70, 40, 29], d: [10, 110, 29] } as const;
  const drawn = (grown: number) =>
    Object.fromEntries(Object.entries(usual).map(([id, [x, y]], i) => [id, [x, y, 18 + ((i + grown) % 4)]])) as Record<
      string,
      [number, number, number]
    >;
  const at = (grown: number) => {
    const nodes = Object.keys(usual).map((id, i) =>
      node(id, { detail: `${8 + i + grown} networks`, weight: 40 + grown }),
    );
    const now = scene(nodes, drawn(grown));
    const labels = placeAtHome(now, now, scene(nodes, usual as unknown as Record<string, [number, number, number]>));
    return [...labels].map(([id, { place }]) => [id, place]);
  };
  expect(at(0)).toHaveLength(4);
  for (const grown of [1, 2, 3]) expect(at(grown)).toEqual(at(0));
});

test("a selection moves only the label in its way", () => {
  const nodes = [node("a"), node("b"), node("far")];
  const map = scene(nodes, { a: [0, 0, 20], b: [200, 0, 20], far: [600, 0, 20] });
  const before = placeLabels(map);
  expect(insist(map, before, { always: ["a"], wanted: [] })).toBe(before);
  const reserved = before.get("a")!.box;
  const after = insist(map, before, { reserved, always: [], wanted: [] });
  expect(overlaps(after.get("a")!.box, reserved)).toBe(false);
  expect(after.get("b")).toEqual(before.get("b"));
  expect(after.get("far")).toEqual(before.get("far"));
});

test("the selected node always says who it is, a marked one where it covers no node", () => {
  const packed = crowd(400);
  const before = placeLabels(packed);
  const hidden = packed.nodes.map((n) => n.id).find((id) => !before.has(id))!;
  const after = insist(packed, before, { always: [hidden], wanted: [] });
  expect(after.has(hidden)).toBe(true);
  // What lay under its label gave way; no other label moved.
  const own = after.get(hidden)!.box;
  for (const [id, { box }] of before) if (!overlaps(box, own)) expect(after.get(id)?.box).toEqual(box);
  const walled: Drawn = new Map(
    packed.nodes.map((n, i) => [n.id, { x: (i % 20) * 8, y: Math.floor(i / 20) * 8, r: 6 }]),
  );
  const none = { ...packed, drawn: walled };
  expect(insist(none, new Map(), { always: [], wanted: ["n210"] }).has("n210")).toBe(false);
});
