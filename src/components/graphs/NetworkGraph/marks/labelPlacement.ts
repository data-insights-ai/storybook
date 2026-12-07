import type { NetworkGraphNode } from "../layout/graph";
import { truncated } from "./truncated";

// What a label's box measures before it is drawn: wide enough for the type it is set in.
const NAME_CHAR = 7;
const DETAIL_CHAR = 6.6;
const LINE = 16;
const PAD = 6;
const GAP = 4;

type Box = { left: number; top: number; right: number; bottom: number };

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

function boxOf(node: NetworkGraphNode, at: { x: number; y: number; r: number }): Box {
  const name = [...truncated(node.label)].length * NAME_CHAR;
  const detail = node.detail ? [...truncated(node.detail)].length * DETAIL_CHAR : 0;
  const half = Math.max(name, detail) / 2 + PAD;
  const top = at.y + at.r + GAP;
  return { left: at.x - half, top, right: at.x + half, bottom: top + (node.detail ? 2 : 1) * LINE + PAD };
}

const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * The nodes whose labels are drawn: in order of what matters (the selected
 * and focused node, the marked, the dangerous, hubs, gateways, the new,
 * groups before hosts, the heavier first), each one whose label does not
 * run into a label already placed. A node without its label keeps its name
 * on its button and in its title.
 */
export function labelledNodes(
  nodes: NetworkGraphNode[],
  drawn: Map<string, { x: number; y: number; r: number }>,
  selected?: string,
  focused?: string,
): Set<string> {
  const order = nodes
    .map((node, index) => ({ node, index, rank: rank(node, selected, focused) }))
    .sort((a, b) => a.rank - b.rank || (b.node.weight ?? 0) - (a.node.weight ?? 0) || a.index - b.index);
  const placed: Box[] = [];
  const shown = new Set<string>();
  for (const { node, rank } of order) {
    const at = drawn.get(node.id);
    if (!at) continue;
    const box = boxOf(node, at);
    // The selected and the focused node always say who they are.
    if (rank > 1 && placed.some((other) => overlaps(box, other))) continue;
    placed.push(box);
    shown.add(node.id);
  }
  return shown;
}
