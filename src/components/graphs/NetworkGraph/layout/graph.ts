/** What a node stands for, and so its shape. */
export type NetworkGraphNodeKind = "gateway" | "group" | "host" | "external" | "folded";

/** A node's status: `danger` for one that needs attention, such as open findings. */
export type NetworkGraphTone = "neutral" | "danger";

/** One place on the map: a zone, a network, a host, a gateway between them, or several folded into one. */
export type NetworkGraphNode = {
  id: string;
  label: string;
  /** A second line under the label, such as what the node holds. */
  detail?: string;
  /** `gateway` a diamond, `group` a large circle, `host` a small one, `external` a dashed circle, `folded` a stack. */
  kind: NetworkGraphNodeKind;
  /** Sets the size: the area grows with the weight, relative to the heaviest node of its kind. */
  weight?: number;
  /** Drawn with an extra ring. */
  hub?: boolean;
  /** Highlighted; once any node or edge is marked, the rest are dimmed. */
  marked?: boolean;
  /** New since the reader last looked: a dashed outline. */
  fresh?: boolean;
  /** `danger` colours the node and gives it an exclamation mark: `detail`, which is read in its name, says what is wrong ("2 findings"). */
  tone?: NetworkGraphTone;
};

/**
 * Traffic between two nodes. Edges that join the same two nodes stand side
 * by side. An edge is not drawn when it names a node the graph does not
 * hold, or leads from a node back to itself: say that in the node's `detail`.
 */
export type NetworkGraphEdge = {
  id: string;
  source: string;
  target: string;
  /** Sets the stroke width, on a log scale relative to the heaviest edge. */
  weight?: number;
  /** Named on hover, and written beside the edge while it is selected. An edge takes no focus. */
  label?: string;
  /** Drawn with an arrow head at the target. */
  directed?: boolean;
  /** Highlighted; once any node or edge is marked, the rest are dimmed. */
  marked?: boolean;
  /** New since the reader last looked: a dashed line. */
  fresh?: boolean;
  tone?: NetworkGraphTone;
};

const RADIUS: Record<NetworkGraphNodeKind, [number, number]> = {
  gateway: [14, 22],
  group: [18, 40],
  host: [5, 12],
  external: [16, 30],
  folded: [12, 24],
};

const STROKE: [number, number] = [1, 5];

/** The radius the layout counts with, the middle of the kind's, and the room it keeps in the frame, the largest: whatever a node weighs. */
export const layoutRadii = (kind: NetworkGraphNodeKind) => {
  const [min, max] = RADIUS[kind];
  return { r: (min + max) / 2, room: max };
};

/** Each node's radius: the area grows with the weight, relative to the heaviest node of its kind. */
export function radiiOf(nodes: NetworkGraphNode[]): Map<string, number> {
  const heaviest = new Map<NetworkGraphNodeKind, number>();
  for (const node of nodes) heaviest.set(node.kind, Math.max(heaviest.get(node.kind) ?? 0, node.weight ?? 0));
  return new Map(
    nodes.map((node) => {
      const [min, max] = RADIUS[node.kind];
      const top = heaviest.get(node.kind) ?? 0;
      const share = top > 0 ? Math.sqrt(Math.max(0, node.weight ?? 0) / top) : 0;
      return [node.id, min + (max - min) * share];
    }),
  );
}

/** Each edge's stroke width: logarithmic in the weight, relative to the heaviest edge. */
export function widthsOf(edges: NetworkGraphEdge[]): Map<string, number> {
  const top = Math.log1p(Math.max(0, ...edges.map((edge) => edge.weight ?? 0)));
  const [min, max] = STROKE;
  return new Map(
    edges.map((edge) => {
      const share = top > 0 ? Math.log1p(Math.max(0, edge.weight ?? 0)) / top : 0;
      return [edge.id, min + (max - min) * share];
    }),
  );
}

/** Which of the edges between its two nodes an edge is, counted from the middle: 0 for a single one, -0.5 and 0.5 for two. */
export type Lane = { at: number; of: number };

/** The two ends of an edge in one order, whichever way it leads. */
export const pairOf = ({ source, target }: NetworkGraphEdge): [string, string] =>
  source < target ? [source, target] : [target, source];

/** Each edge's lane beside the others of its pair; the side is the pair's, so an edge back does not fall on the one there. */
export function lanesOf(edges: NetworkGraphEdge[]): Map<string, Lane> {
  const pairs = new Map<string, NetworkGraphEdge[]>();
  for (const edge of edges) {
    const key = JSON.stringify(pairOf(edge));
    pairs.set(key, [...(pairs.get(key) ?? []), edge]);
  }
  return new Map(
    [...pairs.values()].flatMap((pair) =>
      pair.map((edge, i): [string, Lane] => {
        const at = i - (pair.length - 1) / 2;
        return [edge.id, { at: edge.source < edge.target ? at : -at, of: pair.length }];
      }),
    ),
  );
}

/** The edges between two different nodes that are both drawn: the caller's data may name a node it left out. */
export function drawnEdges(nodes: NetworkGraphNode[], edges: NetworkGraphEdge[]) {
  const ids = new Set(nodes.map((node) => node.id));
  return edges.filter((edge) => edge.source !== edge.target && ids.has(edge.source) && ids.has(edge.target));
}
