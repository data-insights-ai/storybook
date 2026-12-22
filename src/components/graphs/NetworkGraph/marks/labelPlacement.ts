import type { NetworkGraphNode } from "../layout/graph";
import { textWidth } from "../../../../internal/textWidth";
import type { Box } from "../../view";
import { MARK_R } from "./DangerMark";
import { truncated } from "./truncated";

// What a label's box measures before it is drawn.
const LINE = 16;
const PAD = 6;
const GAP = 4;

const rank = (node: NetworkGraphNode, selected?: string, focused?: string) =>
  node.id === selected
    ? 0
    : node.id === focused
      ? 1
      : node.marked
        ? 2
        : node.tone === "danger"
          ? 3
          : node.hub
            ? 4
            : node.kind === "gateway"
              ? 5
              : node.fresh
                ? 6
                : node.kind === "host"
                  ? 8
                  : 7;

/** Where a label stands: under its node, or over it when the room under it is taken. */
export type LabelSide = "below" | "above";

/** The height of a label's block: one line, or two with a detail. */
export const labelHeight = (node: NetworkGraphNode) => (node.detail ? 2 : 1) * LINE + PAD;

function boxOf(node: NetworkGraphNode, at: { x: number; y: number; r: number }, side: LabelSide): Box {
  const name = textWidth(truncated(node.label), "name");
  const detail = node.detail ? textWidth(truncated(node.detail)) : 0;
  const half = Math.max(name, detail) / 2 + PAD;
  const top = side === "below" ? at.y + at.r + GAP : at.y - at.r - GAP - labelHeight(node);
  return { left: at.x - half, top, right: at.x + half, bottom: top + labelHeight(node) };
}

type Drawn = Map<string, { x: number; y: number; r: number }>;

const shapesOf = (drawn: Drawn): Box[] =>
  [...drawn.values()].map(({ x, y, r }) => ({ left: x - r, top: y - r, right: x + r, bottom: y + r }));

const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * The nodes whose labels are drawn and on which side: in order of what
 * matters (the selected and focused node, the marked, the dangerous, hubs,
 * gateways, the new, groups before hosts, the heavier first), each one
 * whose label does not run into a label already placed, under its node or,
 * when that room is taken, over it. A label also keeps off `reserved`, the
 * room of the selected edge's label. A node without its label keeps its
 * name on its button and in its title.
 */
export function labelledNodes(
  nodes: NetworkGraphNode[],
  drawn: Drawn,
  selected?: string,
  focused?: string,
  reserved?: Box,
): Map<string, LabelSide> {
  const order = nodes
    .map((node, index) => ({ node, index, rank: rank(node, selected, focused) }))
    .sort((a, b) => a.rank - b.rank || (b.node.weight ?? 0) - (a.node.weight ?? 0) || a.index - b.index);
  // A label covers no node: every shape is taken room before the first label is placed.
  const placed = shapesOf(drawn);
  if (reserved) placed.push(reserved);
  const shown = new Map<string, LabelSide>();
  const free = (box: Box) => !placed.some((other) => overlaps(box, other));
  for (const { node, rank } of order) {
    const at = drawn.get(node.id);
    if (!at) continue;
    // The selected and the focused node always say who they are.
    const side =
      (["below", "above"] as const).find((s) => free(boxOf(node, at, s))) ?? (rank <= 1 ? "below" : undefined);
    if (!side) continue;
    placed.push(boxOf(node, at, side));
    shown.set(node.id, side);
  }
  return shown;
}

/** How far an edge label's top stands above the point of the edge it is written on: it covers the line there. */
const EDGE_LIFT = 9;
/** Where along the edge its label may stand, the middle first, then ever further to either side. */
const EDGE_PLACES = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82];

/** Where the selected edge's label is drawn (its top middle), and the room it takes. */
export type EdgeLabelPlace = { x: number; y: number; box: Box };

/**
 * The place of an edge's label along the edge: nearest the middle where it
 * covers no node and none of the names `labelledNodes` places. Where every
 * place costs a name, it takes the one whose name matters least, and that
 * node's label moves or gives way (`reserved`); where every place lies on
 * a node, the middle.
 */
export function edgeLabelAt(
  text: string,
  ends: { x1: number; y1: number; x2: number; y2: number },
  nodes: NetworkGraphNode[],
  drawn: Drawn,
  focused?: string,
): EdgeLabelPlace {
  const half = textWidth(text, "name") / 2 + PAD;
  const places = EDGE_PLACES.map((share): EdgeLabelPlace => {
    const x = ends.x1 + (ends.x2 - ends.x1) * share;
    const y = ends.y1 + (ends.y2 - ends.y1) * share - EDGE_LIFT;
    return { x, y, box: { left: x - half, top: y, right: x + half, bottom: y + LINE + PAD } };
  });
  const shapes = shapesOf(drawn);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  // In order of what matters, as `labelledNodes` places them.
  const names = [...labelledNodes(nodes, drawn, undefined, focused)].map(([id, side]) =>
    boxOf(byId.get(id)!, drawn.get(id)!, side),
  );
  let best = places[0];
  let kept = -1;
  for (const place of places) {
    if (shapes.some((shape) => overlaps(place.box, shape))) continue;
    const covered = names.findIndex((name) => overlaps(place.box, name));
    if (covered === -1) return place;
    if (covered > kept) [best, kept] = [place, covered];
  }
  return best;
}

/** Where along an edge its danger mark may stand, the middle first. */
const MARK_PLACES = [0.5, ...Array.from({ length: 16 }, (_, i) => [0.5 - (i + 1) / 40, 0.5 + (i + 1) / 40]).flat()];

/**
 * The point of an edge its danger mark stands on: nearest the middle where
 * the line is seen, clear of every node, of the names in `labelled` and of
 * `reserved`, the selected edge's label. Where no place is clear it takes the
 * one that covers least.
 */
export function dangerMarkAt(
  ends: { x1: number; y1: number; x2: number; y2: number },
  nodes: NetworkGraphNode[],
  drawn: Drawn,
  labelled: Map<string, LabelSide>,
  reserved?: Box,
): { x: number; y: number } {
  const taken = shapesOf(drawn);
  if (reserved) taken.push(reserved);
  for (const node of nodes) {
    const side = labelled.get(node.id);
    if (side) taken.push(boxOf(node, drawn.get(node.id)!, side));
  }
  const places = MARK_PLACES.map((share) => ({
    x: ends.x1 + (ends.x2 - ends.x1) * share,
    y: ends.y1 + (ends.y2 - ends.y1) * share,
  }));
  const covered = ({ x, y }: { x: number; y: number }) =>
    taken.reduce((sum, box) => {
      const across = Math.min(box.right, x + MARK_R) - Math.max(box.left, x - MARK_R);
      const down = Math.min(box.bottom, y + MARK_R) - Math.max(box.top, y - MARK_R);
      return sum + Math.max(0, across) * Math.max(0, down);
    }, 0);
  return places.reduce((best, place) => (covered(place) < covered(best) ? place : best));
}
