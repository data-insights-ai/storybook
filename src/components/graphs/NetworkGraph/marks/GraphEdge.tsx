import { memo, type MouseEvent } from "react";
import { cx } from "../../../../internal/cx";
import type { NetworkGraphEdge } from "../layout/graph";

const ARROW = 7;

export type EdgeEnds = { x1: number; y1: number; x2: number; y2: number };

/**
 * The line between two drawn nodes, trimmed to their outlines, so an arrow
 * head ends on the target's edge; null where the nodes overlap.
 */
export function edgeEnds(
  source: { x: number; y: number; r: number },
  target: { x: number; y: number; r: number },
): EdgeEnds | null {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const length = Math.hypot(dx, dy);
  if (length <= source.r + target.r + 1) return null;
  const ux = dx / length;
  const uy = dy / length;
  return {
    x1: source.x + ux * source.r,
    y1: source.y + uy * source.r,
    x2: target.x - ux * (target.r + 2),
    y2: target.y - uy * (target.r + 2),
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
      <line className="di-netgraph-edge-hit" x1={x1} y1={y1} x2={x2} y2={y2} />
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

/** The selected edge's label, written at its middle on a ground of its own. */
export function EdgeLabel({ ends, text }: { ends: EdgeEnds; text: string }) {
  return (
    <g
      className="di-netgraph-label is-edge"
      transform={`translate(${(ends.x1 + ends.x2) / 2} ${(ends.y1 + ends.y2) / 2 - 9})`}
      aria-hidden
    >
      <rect className="di-netgraph-label-ground" data-measure />
      <text className="di-netgraph-label-name" y={2}>
        {text}
      </text>
    </g>
  );
}
