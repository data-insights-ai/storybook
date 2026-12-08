import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import { drawnEdges, radiiOf, type NetworkGraphEdge, type NetworkGraphNode } from "./graph";

/** Where a node sits, in layout units (pixels at zoom 1), and how large it is drawn. */
export type Placed = { x: number; y: number; r: number };

export type Box = { left: number; top: number; right: number; bottom: number };

const TICKS = 300;
const SEED = 0x2f6b;
// Room round a node for its label, which stands below or above it and reaches past it on both sides.
const LABEL_ROOM = 40;

type Body = SimulationNodeDatum & { id: string; r: number; gateway: boolean };

/** A linear congruential generator, so every run of the simulation draws the same numbers. */
export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

/**
 * Lays the graph out once, synchronously: a force simulation run a fixed
 * number of ticks from a fixed seed, so the same nodes and edges always
 * land in the same places and nothing moves after the first frame.
 * A gateway's own links are short and strong, so the groups it joins
 * settle round it; gateways push each other apart instead of meeting in
 * the centre, so each stands among its own groups.
 */
export function layoutGraph(nodes: NetworkGraphNode[], edges: NetworkGraphEdge[]): Map<string, Placed> {
  const radii = radiiOf(nodes);
  const bodies: Body[] = nodes.map((node) => ({
    id: node.id,
    r: radii.get(node.id) ?? 0,
    gateway: node.kind === "gateway",
  }));
  const links: SimulationLinkDatum<Body>[] = drawnEdges(nodes, edges).map((edge) => ({
    source: edge.source,
    target: edge.target,
  }));
  const pull = 0.04;
  const atGateway = (link: SimulationLinkDatum<Body>) => (link.source as Body).gateway || (link.target as Body).gateway;
  const simulation = forceSimulation(bodies)
    .randomSource(seeded(SEED))
    .force(
      "link",
      forceLink<Body, SimulationLinkDatum<Body>>(links)
        .id((body) => body.id)
        .distance((link) => (atGateway(link) ? 120 : 64) + (link.source as Body).r + (link.target as Body).r)
        .strength((link) => (atGateway(link) ? 1 : 0.3)),
    )
    .force(
      "charge",
      forceManyBody<Body>().strength((body) => (body.gateway ? -600 : -120 - body.r * 8)),
    )
    .force(
      "collide",
      forceCollide<Body>((body) => body.r + LABEL_ROOM),
    )
    .force("x", forceX<Body>(0).strength(pull))
    .force("y", forceY<Body>(0).strength(pull))
    .stop();
  simulation.tick(TICKS);
  return new Map(bodies.map((body) => [body.id, { x: body.x ?? 0, y: body.y ?? 0, r: body.r }]));
}

/** What the layout covers, each node with its radius; an empty graph covers a point. */
export function boundsOf(placed: Iterable<Placed>): Box {
  let box: Box | null = null;
  for (const { x, y, r } of placed) {
    box = box
      ? {
          left: Math.min(box.left, x - r),
          top: Math.min(box.top, y - r),
          right: Math.max(box.right, x + r),
          bottom: Math.max(box.bottom, y + r),
        }
      : { left: x - r, top: y - r, right: x + r, bottom: y + r };
  }
  return box ?? { left: 0, top: 0, right: 0, bottom: 0 };
}

/** A key that changes only when the layout would: the nodes, their kinds and weights, and the edges' ends. */
export function layoutKey(nodes: NetworkGraphNode[], edges: NetworkGraphEdge[]) {
  return JSON.stringify([
    nodes.map((node) => [node.id, node.kind, node.weight ?? 0]),
    edges.map((edge) => [edge.source, edge.target]),
  ]);
}
