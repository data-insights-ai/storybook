import type { Box } from "../../view";
import type { FlowPlace, FlowStep, FlowTrigger } from "./steps";

/** A node's box, in layout units (pixels at zoom 1). */
export const NODE_W = 224;
export const NODE_H = 76;
/** Room beside a node for its actions button. */
const SIDE = 44;
/** A column: a node and its actions on both sides, so neighbouring columns never touch. */
export const COLUMN = NODE_W + 2 * SIDE;
/** The run of line between two nodes; a drop point stands in its middle. */
export const DROP_GAP = 56;
/** From a node's bottom to the line that forks to its branches, and from the lowest branch to the join. */
const FORK = 20;
/** The band under the fork that holds the branch labels. */
const LABEL_BAND = 36;
const BRANCH_GAP = 16;

export type Point = { x: number; y: number };

export type PlacedNode = { id: string; x: number; y: number; step?: FlowStep; trigger?: FlowTrigger };
export type PlacedDrop = { key: string; place: FlowPlace; x: number; y: number };
export type PlacedLabel = { id: string; text: string; x: number; y: number };

/** The drawing of a flow, in layout units: node and drop point centres, branch labels, joins, and the lines. */
export type FlowLayout = {
  nodes: PlacedNode[];
  drops: PlacedDrop[];
  labels: PlacedLabel[];
  joins: Point[];
  lines: Point[][];
  /** Nodes and drop points in reading order: the order of the Tab key. */
  order: (PlacedNode | PlacedDrop)[];
  box: Box;
};

export const dropKey = (place: FlowPlace) => `${place.branch ?? ""}:${place.index}`;

/** How wide a list is drawn: one column, or the widest of its steps' branches side by side. */
function widthOf(steps: FlowStep[]): number {
  let width = COLUMN;
  for (const step of steps) if (step.branches?.length) width = Math.max(width, blockWidth(step));
  return width;
}

const blockWidth = (step: FlowStep) =>
  (step.branches ?? []).reduce((sum, branch, at) => sum + widthOf(branch.steps) + (at > 0 ? BRANCH_GAP : 0), 0);

/**
 * Lays a flow out from top to bottom: the trigger, then each list as a
 * column of nodes with a drop point before, between and after them. A step
 * with branches forks into columns side by side, each its own list, which
 * join again under the lowest of them. The same steps always land in the
 * same places; nothing is placed by hand.
 */
export function layoutFlow(steps: FlowStep[], trigger?: FlowTrigger, drops = true): FlowLayout {
  const out: FlowLayout = { nodes: [], drops: [], labels: [], joins: [], lines: [], order: [], box: box(0, 0, 0) };
  function place(item: PlacedNode | PlacedDrop) {
    if ("place" in item) out.drops.push(item);
    else out.nodes.push(item);
    out.order.push(item);
  }
  let top = 0;
  if (trigger) {
    place({ id: trigger.id, x: 0, y: NODE_H / 2, trigger });
    top = NODE_H;
  }
  const gap = drops ? DROP_GAP : DROP_GAP / 2;

  function list(items: FlowStep[], branch: string | undefined, cx: number, start: number): number {
    let at: Point = { x: cx, y: start };
    let y = start;
    const drop = (index: number) => {
      if (drops) place({ key: dropKey({ branch, index }), place: { branch, index }, x: cx, y: y + gap / 2 });
      y += gap;
    };
    drop(0);
    items.forEach((step, index) => {
      out.lines.push([at, { x: cx, y }]);
      place({ id: step.id, x: cx, y: y + NODE_H / 2, step });
      y += NODE_H;
      at = { x: cx, y };
      const branches = step.branches ?? [];
      if (branches.length > 0) {
        const fork = y + FORK;
        const branchTop = fork + LABEL_BAND;
        let left = cx - blockWidth(step) / 2;
        const ends = branches.map((b) => {
          const width = widthOf(b.steps);
          const bx = left + width / 2;
          left += width + BRANCH_GAP;
          out.lines.push([at, { x: cx, y: fork }, { x: bx, y: fork }, { x: bx, y: branchTop }]);
          out.labels.push({ id: b.id, text: b.label, x: bx, y: fork + LABEL_BAND / 2 });
          return { x: bx, y: list(b.steps, b.id, bx, branchTop) };
        });
        const join = Math.max(...ends.map((end) => end.y)) + FORK;
        for (const end of ends) out.lines.push([end, { x: end.x, y: join }, { x: cx, y: join }]);
        out.joins.push({ x: cx, y: join });
        y = join;
        at = { x: cx, y };
      }
      drop(index + 1);
    });
    out.lines.push([at, { x: cx, y }]);
    return y;
  }

  const bottom = list(steps, undefined, 0, top);
  out.box = box(widthOf(steps), 0, bottom);
  return out;
}

function box(width: number, top: number, bottom: number): Box {
  return { left: -width / 2, top, right: width / 2, bottom };
}
