import type { NetworkGraphNode } from "../../layout/graph";
import { textWidth } from "../../../../../internal/textWidth";
import type { Box } from "../../../view";
import { MARK_R, markOffset } from "../DangerMark";
import { truncated } from "./truncated";

/** Where a node is drawn, with its radius as drawn. */
export type Point = { x: number; y: number; r: number };
export type Drawn = Map<string, Point>;

/** A drawn line, such as an edge between two nodes. */
export type Line = { x1: number; y1: number; x2: number; y2: number };

/** One text line of a label, and the room its ground keeps at both ends of the text. */
export const LINE = 16;
const PAD = 4;
/** Gap between a shape and its label. */
const GAP = 4;

export type Size = { width: number; height: number };
/** How large a node's label is drawn: `full` with its detail under its name, `brief` with the name alone. */
export type LabelSize = { full: Size; brief: Size };

export function sizeOf(node: Pick<NetworkGraphNode, "label" | "detail">): LabelSize {
  const name = textWidth(truncated(node.label), "name") + 2 * PAD;
  const brief = { width: name, height: LINE + 2 };
  if (!node.detail) return { full: brief, brief };
  return { full: { width: Math.max(name, textWidth(truncated(node.detail)) + 2 * PAD), height: 2 * LINE + 2 }, brief };
}

/** Steps in which a label's room grows, about two digits: a count that changes moves no label. */
const WIDTH_STEP = 14;
export const inSteps = ({ full, brief }: LabelSize): LabelSize => {
  const step = (size: Size) => ({ ...size, width: Math.ceil(size.width / WIDTH_STEP) * WIDTH_STEP });
  const short = step(brief);
  return { full: full === brief ? short : step(full), brief: short };
};

/**
 * Where a label stands beside its node: the side, and how far it is moved
 * along the shape, in halves of the label's length there. 0 is centred on
 * the node; at 1 or -1 one of its ends stands at the node's middle.
 */
export type LabelPlace = { side: "below" | "above" | "right" | "left"; along: number };

/** How a label's lines line up: towards its node where it stands to one side of it. */
export const alignOf = ({ side, along }: LabelPlace): "start" | "middle" | "end" => {
  if (side === "right") return "start";
  if (side === "left") return "end";
  return along > 0.9 ? "start" : along < -0.9 ? "end" : "middle";
};

/** The x of the text in its box, for the way its lines line up. */
export const textX = (box: Box, place: LabelPlace) =>
  ({ start: box.left + PAD, middle: (box.left + box.right) / 2, end: box.right - PAD })[alignOf(place)];

/** The circles behind a folded node's front one stand this far up and right, each. */
export const foldStep = (r: number) => Math.max(2, r / 5);

/** How far a node's marks reach past its middle, up and to the right: more than its radius with a danger mark or a stack. */
const reachOf = (node: NetworkGraphNode, r: number) =>
  Math.max(r, node.kind === "folded" ? r + 2 * foldStep(r) : 0, node.tone === "danger" ? markOffset(r) + MARK_R : 0);

/** The box of a node's label at a place. */
export function boxAt(node: NetworkGraphNode, at: Point, size: Size, { side, along }: LabelPlace): Box {
  const { width, height } = size;
  const reach = reachOf(node, at.r);
  const across = side === "below" || side === "above";
  const left = across
    ? at.x + ((along - 1) * width) / 2
    : side === "right"
      ? at.x + reach + GAP
      : at.x - at.r - GAP - width;
  const top = !across
    ? at.y + ((along - 1) * height) / 2
    : side === "below"
      ? at.y + at.r + GAP
      : at.y - reach - GAP - height;
  return { left, top, right: left + width, bottom: top + height };
}

export const overlaps = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

export const holds = (frame: Box, box: Box) =>
  box.left >= frame.left && box.right <= frame.right && box.top >= frame.top && box.bottom <= frame.bottom;

/** What a node paints: circles and diamonds, not the squares around them. */
export type Shape = Point & { diamond?: boolean };

export function shapesOf(node: NetworkGraphNode, at: Point): Shape[] {
  const { x, y, r } = at;
  const shapes: Shape[] = [{ x, y, r: node.hub ? r + 4 : r, diamond: node.kind === "gateway" && !node.hub }];
  if (node.kind === "folded") {
    const step = foldStep(r);
    shapes.push({ x: x + step, y: y - step, r }, { x: x + 2 * step, y: y - 2 * step, r });
  }
  if (node.tone === "danger") shapes.push({ x: x + markOffset(r), y: y - markOffset(r), r: MARK_R });
  return shapes;
}

/** Whether a shape comes closer to a box than `room`. */
export function touches(box: Box, { x, y, r, diamond }: Shape, room = 0): boolean {
  const dx = Math.max(box.left - x, 0, x - box.right);
  const dy = Math.max(box.top - y, 0, y - box.bottom);
  return (diamond ? dx + dy : Math.hypot(dx, dy)) < r + room;
}

/** How much of a line runs through a box, in pixels. */
export function lengthIn(box: Box, { x1, y1, x2, y2 }: Line): number {
  let from = 0;
  let to = 1;
  for (const [start, step, low, high] of [
    [x1, x2 - x1, box.left, box.right],
    [y1, y2 - y1, box.top, box.bottom],
  ]) {
    if (step === 0) {
      if (start <= low || start >= high) return 0;
      continue;
    }
    const a = (low - start) / step;
    const b = (high - start) / step;
    from = Math.max(from, Math.min(a, b));
    to = Math.min(to, Math.max(a, b));
    if (from >= to) return 0;
  }
  return (to - from) * Math.hypot(x2 - x1, y2 - y1);
}
