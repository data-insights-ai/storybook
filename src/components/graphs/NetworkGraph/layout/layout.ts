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
import type { Box } from "../../view";
import { drawnEdges, layoutRadii, pairOf, type NetworkGraphEdge, type NetworkGraphNode } from "./graph";

/** Where a node sits, in layout units (pixels at zoom 1), the room it may take there and its kind's usual radius. */
export type Placed = { x: number; y: number; r: number; usual: number };

const TICKS = 300;
/** Up to this many nodes the simulation runs all its ticks; past it fewer, so the time grows with the nodes, not faster. */
const FULL_TICKS_NODES = 250;
const MIN_TICKS = 60;
const SEED = 0x2f6b;
// Room round a node for its label, which stands below or above it and reaches past it on both sides.
const LABEL_ROOM = 40;

type Body = SimulationNodeDatum & { id: string; r: number; room: number; gateway: boolean };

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
 * land in the same places and nothing moves after the first frame. Only
 * which nodes there are, their kinds and which of them are joined count:
 * a weight, a name or the order they come in moves nothing.
 * A gateway's own links are short and strong, so the groups it joins
 * settle round it; gateways push each other apart instead of meeting in
 * the centre, so each stands among its own groups.
 */
export function layoutGraph(nodes: NetworkGraphNode[], edges: NetworkGraphEdge[]): Map<string, Placed> {
  const { bodies: placed, pairs } = shapeOf(nodes, edges);
  const bodies: Body[] = placed.map(([id, kind]) => ({ id, ...layoutRadii(kind), gateway: kind === "gateway" }));
  const links: SimulationLinkDatum<Body>[] = pairs.map(([source, target]) => ({ source, target }));
  const ticks = Math.max(MIN_TICKS, Math.round(TICKS * Math.min(1, FULL_TICKS_NODES / nodes.length)));
  const pull = 0.04;
  const atGateway = (link: SimulationLinkDatum<Body>) => (link.source as Body).gateway || (link.target as Body).gateway;
  const simulation = forceSimulation(bodies)
    .randomSource(seeded(SEED))
    // Fewer ticks cool faster, so the simulation comes to rest in either case.
    .alphaDecay(1 - 0.001 ** (1 / ticks))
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
  simulation.tick(ticks);
  return new Map(bodies.map((body) => [body.id, { x: body.x ?? 0, y: body.y ?? 0, r: body.room, usual: body.r }]));
}

/** What the layout covers, each node with its radius; an empty graph covers a point. */
export function boundsOf(placed: Iterable<Omit<Placed, "usual">>): Box {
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

/**
 * What the layout depends on, in an order of its own: the nodes with their
 * kinds, the gateways and the best connected first, since the first bodies
 * start in the middle and the others settle round them; and the pairs of nodes that are joined.
 */
function shapeOf(nodes: NetworkGraphNode[], edges: NetworkGraphEdge[]) {
  const before = (a: string[], b: string[]) => (a[0] === b[0] ? (a[1]! < b[1]! ? -1 : 1) : a[0]! < b[0]! ? -1 : 1);
  const pairs = new Map(drawnEdges(nodes, edges).map((edge) => [JSON.stringify(pairOf(edge)), pairOf(edge)]));
  const joined = new Map<string, number>();
  for (const id of [...pairs.values()].flat()) joined.set(id, (joined.get(id) ?? 0) + 1);
  const links = ([id]: string[]) => joined.get(id!) ?? 0;
  return {
    bodies: nodes
      .map((node): [string, NetworkGraphNode["kind"]] => [node.id, node.kind])
      .sort((a, b) => Number(b[1] === "gateway") - Number(a[1] === "gateway") || links(b) - links(a) || before(a, b)),
    pairs: [...pairs.values()].sort(before),
  };
}

/** A key that changes only when the layout would. */
export const layoutKey = (nodes: NetworkGraphNode[], edges: NetworkGraphEdge[]) =>
  JSON.stringify(shapeOf(nodes, edges));
