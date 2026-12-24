import type { NetworkGraphNode } from "../../layout/graph";
import { textWidth } from "../../../../../internal/textWidth";
import type { Box } from "../../../view";
import { MARK_R } from "../DangerMark";
import { LINE, overlaps, shapesOf, touches, type Drawn, type Line, type Shape } from "./boxes";
import type { Labels } from "./placeLabels";

const PAD = 6;
/** How far an edge label's top stands above the point of the edge it is written on: it covers the line there. */
const EDGE_LIFT = 9;
/** Where along the edge its label may stand, the middle first, then ever further to either side. */
const EDGE_PLACES = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82];

/** Where the selected edge's label is drawn (its top middle), and the room it takes. */
export type EdgeLabelPlace = { x: number; y: number; box: Box };

const allShapes = (nodes: NetworkGraphNode[], drawn: Drawn): Shape[] =>
  nodes.flatMap((node) => {
    const at = drawn.get(node.id);
    return at ? shapesOf(node, at) : [];
  });

const pointOf = (line: Line, share: number) => ({
  x: line.x1 + (line.x2 - line.x1) * share,
  y: line.y1 + (line.y2 - line.y1) * share,
});

/**
 * The place of an edge's label along the edge: nearest the middle where it
 * covers no node and no name. Where every place costs a name, it takes the
 * one whose name matters least, and that name moves or gives way (`insist`);
 * where every place lies on a node, the middle.
 */
export function edgeLabelAt(
  text: string,
  line: Line,
  nodes: NetworkGraphNode[],
  drawn: Drawn,
  labels: Labels,
): EdgeLabelPlace {
  const half = textWidth(text, "name") / 2 + PAD;
  const places = EDGE_PLACES.map((share): EdgeLabelPlace => {
    const at = pointOf(line, share);
    const y = at.y - EDGE_LIFT;
    return { x: at.x, y, box: { left: at.x - half, top: y, right: at.x + half, bottom: y + LINE + PAD } };
  });
  const shapes = allShapes(nodes, drawn);
  const names = [...labels.values()];
  let best = places[0];
  let kept = -1;
  for (const place of places) {
    if (shapes.some((shape) => touches(place.box, shape))) continue;
    const covered = names.findIndex((name) => overlaps(place.box, name.box));
    if (covered === -1) return place;
    if (covered > kept) [best, kept] = [place, covered];
  }
  return best;
}

/** Where along an edge its danger mark may stand, the middle first. */
const MARK_PLACES = [0.5, ...Array.from({ length: 16 }, (_, i) => [0.5 - (i + 1) / 40, 0.5 + (i + 1) / 40]).flat()];

/**
 * The point of an edge its danger mark stands on: nearest the middle where
 * the line is seen, clear of every node, of the names in `labels` and of
 * `reserved`, the selected edge's label. Where no place is clear it takes the
 * one that covers least.
 */
export function dangerMarkAt(
  line: Line,
  nodes: NetworkGraphNode[],
  drawn: Drawn,
  labels: Labels,
  reserved?: Box,
): { x: number; y: number } {
  const taken = [
    ...allShapes(nodes, drawn).map(({ x, y, r }) => ({ left: x - r, top: y - r, right: x + r, bottom: y + r })),
    ...[...labels.values()].map((label) => label.box),
    ...(reserved ? [reserved] : []),
  ];
  const places = MARK_PLACES.map((share) => pointOf(line, share));
  const covered = ({ x, y }: { x: number; y: number }) =>
    taken.reduce((sum, box) => {
      const across = Math.min(box.right, x + MARK_R) - Math.max(box.left, x - MARK_R);
      const down = Math.min(box.bottom, y + MARK_R) - Math.max(box.top, y - MARK_R);
      return sum + Math.max(0, across) * Math.max(0, down);
    }, 0);
  return places.reduce((best, place) => (covered(place) < covered(best) ? place : best));
}
