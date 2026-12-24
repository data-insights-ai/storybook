import { memo, type MouseEvent } from "react";
import { cx } from "../../../../internal/cx";
import type { EdgeLabelPlace } from "./labels/edgePlaces";
import { LabelGround } from "./LabelGround";
import type { Lane, NetworkGraphEdge } from "../layout/graph";

const ARROW = 7;
/** The width of the line that takes the pointer, and the most two edges of one pair stand apart. */
const HIT = 12;
/** The least they stand apart, between nodes too small to hold them all. */
const MIN_APART = 6;

/** Where an edge is drawn, and the width of the line that takes its pointer. */
export type EdgeEnds = { x1: number; y1: number; x2: number; y2: number; hit: number };

/**
 * The line between two drawn nodes, trimmed to their outlines, so an arrow
 * head ends on the target's edge; null where the nodes overlap. Edges of
 * one pair run parallel, each in its lane beside the line between the nodes.
 */
export function edgeEnds(
  source: { x: number; y: number; r: number },
  target: { x: number; y: number; r: number },
  lane: Lane = { at: 0, of: 1 },
): EdgeEnds | null {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const length = Math.hypot(dx, dy);
  if (length <= source.r + target.r + 1) return null;
  const ux = dx / length;
  const uy = dy / length;
  const room = (1.6 * Math.min(source.r, target.r)) / Math.max(1, lane.of - 1);
  const hit = lane.of > 1 ? Math.min(HIT, Math.max(MIN_APART, room)) : HIT;
  const aside = lane.at * hit;
  // How far along the line an outline of radius r is met from its lane.
  const reach = (r: number) => Math.sqrt(Math.max(0, r * r - aside * aside));
  const from = reach(source.r);
  const to = reach(target.r + 2);
  return {
    x1: source.x + ux * from - uy * aside,
    y1: source.y + uy * from + ux * aside,
    x2: target.x - ux * to - uy * aside,
    y2: target.y - uy * to + ux * aside,
    hit,
  };
}

/** One edge: its line, a wider invisible line that takes the pointer, and an arrow head when it is directed. */
export const GraphEdge = memo(function GraphEdge({
  edge,
  ends,
  width,
  selected,
  dimmed,
  onClick,
}: {
  edge: NetworkGraphEdge;
  ends: EdgeEnds;
  width: number;
  selected: boolean;
  dimmed: boolean;
  onClick: (event: MouseEvent<SVGGElement>, id: string) => void;
}) {
  const { x1, y1, x2, y2 } = ends;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const head = ARROW + width;
  // The line stops inside the arrow head, so a wide stroke does not show past its point.
  const back = edge.directed ? head * 0.8 : 0;
  return (
    <g
      className={cx(
        "di-netgraph-edge",
        edge.tone === "danger" && "is-danger",
        edge.marked && "is-marked",
        edge.fresh && "is-fresh",
        selected && "is-selected",
        dimmed && "is-dimmed",
      )}
      data-edge={edge.id}
      onClick={(event) => onClick(event, edge.id)}
    >
      {edge.label ? <title>{edge.label}</title> : null}
      <line className="di-netgraph-edge-hit" x1={x1} y1={y1} x2={x2} y2={y2} style={{ strokeWidth: ends.hit }} />
      <line
        className="di-netgraph-edge-line"
        x1={x1}
        y1={y1}
        x2={x2 - Math.cos(angle) * back}
        y2={y2 - Math.sin(angle) * back}
        style={{ strokeWidth: selected ? width + 1 : width }}
      />
      {edge.directed ? (
        <path
          className="di-netgraph-arrow"
          d={`M0 0 L${-head} ${-head / 2} L${-head} ${head / 2} Z`}
          transform={`translate(${x2} ${y2}) rotate(${(angle * 180) / Math.PI})`}
        />
      ) : null}
    </g>
  );
});

/** The selected edge's label, on a ground of its own, where `edgeLabelAt` puts it. */
export function EdgeLabel({ at, text }: { at: EdgeLabelPlace; text: string }) {
  return (
    <g className="di-netgraph-label is-edge" aria-hidden>
      <LabelGround box={at.box} />
      <text className="di-netgraph-label-name" x={at.x} y={at.y + 3}>
        {text}
      </text>
    </g>
  );
}
