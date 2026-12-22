import { memo, type KeyboardEvent, type MouseEvent } from "react";
import { cx } from "../../../../internal/cx";
import type { NetworkGraphNode } from "../layout/graph";
import { DangerMark, markOffset } from "./DangerMark";
import { labelHeight, type LabelSide } from "./labelPlacement";
import { NodeShape } from "./NodeShape";
import { truncated } from "./truncated";

/** Gap between the shape and its label block. */
const LABEL_GAP = 4;

export type GraphNodeProps = {
  node: NetworkGraphNode;
  /** Where the node is drawn, in the frame's pixels. */
  x: number;
  y: number;
  /** The radius as drawn. */
  r: number;
  selected: boolean;
  dimmed: boolean;
  /** Holds the drawing's one Tab stop. */
  active: boolean;
  onClick: (event: MouseEvent<SVGGElement>, id: string) => void;
  onDoubleClick: (id: string) => void;
  onKeyDown: (event: KeyboardEvent<SVGGElement>, id: string) => void;
  onFocus: (id: string) => void;
};

const nameOf = (node: NetworkGraphNode) => (node.detail ? `${node.label}, ${node.detail}` : node.label);

const states = (node: NetworkGraphNode, selected: boolean, dimmed: boolean) => [
  node.tone === "danger" && "is-danger",
  node.marked && "is-marked",
  node.fresh && "is-fresh",
  selected && "is-selected",
  dimmed && "is-dimmed",
];

/** One node: its shape and its rings, a button named by its label and detail that selects it and opens it. */
export const GraphNode = memo(function GraphNode({
  node,
  x,
  y,
  r,
  selected,
  dimmed,
  active,
  onClick,
  onDoubleClick,
  onKeyDown,
  onFocus,
}: GraphNodeProps) {
  const name = nameOf(node);
  return (
    <g
      className={cx("di-netgraph-node", `is-${node.kind}`, ...states(node, selected, dimmed))}
      transform={`translate(${x} ${y})`}
      role="button"
      tabIndex={active ? 0 : -1}
      aria-label={name}
      aria-pressed={selected}
      data-node={node.id}
      onClick={(event) => onClick(event, node.id)}
      onDoubleClick={() => onDoubleClick(node.id)}
      onKeyDown={(event) => onKeyDown(event, node.id)}
      onFocus={() => onFocus(node.id)}
    >
      <title>{name}</title>
      <circle className="di-netgraph-hit" r={r} />
      {selected ? <circle className="di-netgraph-selection" r={r + 6} /> : null}
      {node.hub ? <circle className="di-netgraph-hub" r={r + 3.5} /> : null}
      <NodeShape kind={node.kind} r={r} />
      {node.tone === "danger" ? <DangerMark x={markOffset(r)} y={-markOffset(r)} /> : null}
      {active ? (
        <foreignObject className="di-netgraph-focus" x={-r} y={-r} width={2 * r} height={2 * r} aria-hidden>
          <div />
        </foreignObject>
      ) : null}
    </g>
  );
});

/**
 * A node's label and detail under its shape, or over it when `side` says
 * so, on a ground of the surface's colour. Drawn in a layer above every
 * node, so no shape lies over a label; the node's button carries the same
 * words as its name.
 */
export const NodeLabel = memo(function NodeLabel({
  node,
  x,
  y,
  r,
  selected,
  dimmed,
  side = "below",
}: Pick<GraphNodeProps, "node" | "x" | "y" | "r" | "selected" | "dimmed"> & { side?: LabelSide }) {
  const top = side === "below" ? y + r + LABEL_GAP : y - r - LABEL_GAP - labelHeight(node);
  return (
    <g className={cx("di-netgraph-label", ...states(node, selected, dimmed))} transform={`translate(${x} ${top})`}>
      <rect className="di-netgraph-label-ground" data-measure />
      <text className="di-netgraph-label-name" y={2}>
        {truncated(node.label)}
      </text>
      {node.detail ? (
        <text className="di-netgraph-label-detail" y={18}>
          {truncated(node.detail)}
        </text>
      ) : null}
    </g>
  );
});
