import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { ArrowUpLeft, Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "../../actions/Button";
import { Toolbar } from "../../actions/Toolbar";
import { cx } from "../../../internal/cx";
import { takeSlot } from "../../../internal/slots";
import { useWidth } from "../../../internal/useWidth";
import {
  drawnEdges,
  lanesOf,
  radiiOf,
  widthsOf,
  type Lane,
  type NetworkGraphEdge,
  type NetworkGraphNode,
} from "./layout/graph";
import { boundsOf, layoutGraph, layoutKey, type Placed } from "./layout/layout";
import { EdgeLabel, edgeEnds, GraphEdge } from "./marks/GraphEdge";
import { GraphNode, NodeLabel } from "./marks/GraphNode";
import { DangerMark } from "./marks/DangerMark";
import { dangerMarkAt, edgeLabelAt, labelledNodes } from "./marks/labelPlacement";
import { useFontLoads } from "../../../internal/textWidth";
import { NodeShape } from "./marks/NodeShape";
import {
  canZoomIn,
  canZoomOut,
  centreOn,
  nextInDirection,
  usePanZoom,
  zoomAt,
  ZOOM_STEP,
  type Direction,
} from "../view";
import "./NetworkGraph.css";

export type { NetworkGraphEdge, NetworkGraphNode, NetworkGraphNodeKind, NetworkGraphTone } from "./layout/graph";

/** What a selection is: a node, an edge, or nothing. */
export type NetworkGraphTarget = "node" | "edge";

/** A node keeps at least this share of its size when zoomed out, and never grows past it when zoomed in. */
const MIN_SHAPE_SCALE = 0.5;
/** How far inside the frame a focused node has to stay before the view follows it. */
const FOLLOW_MARGIN = 48;

const KEYS: Record<string, Direction> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

/** An edge's line between its two nodes as drawn; null where a node is missing or the two overlap. */
function endsIn(
  drawn: Map<string, { x: number; y: number; r: number }>,
  lanes: Map<string, Lane>,
  edge: NetworkGraphEdge,
) {
  const source = drawn.get(edge.source);
  const target = drawn.get(edge.target);
  return source && target ? edgeEnds(source, target, lanes.get(edge.id)) : null;
}

/**
 * A map of a network: zones, networks, hosts and the gateways between them
 * as nodes, the traffic between them as edges. It draws what it is given
 * and folds nothing itself: a caller with thousands of hosts passes their
 * networks, or a `folded` node for the rest, and stays at a few hundred
 * nodes: the layout holds the page for about 0.3 s from 300 nodes on.
 *
 * The layout is a force simulation run once, synchronously, from a fixed
 * seed: the same nodes and edges always land in the same places, and
 * nothing moves after the first frame, nor when a weight, a name or the
 * order changes. Each gateway stands among the groups
 * it joins, and gateways keep apart, so each one's groups settle round it.
 * The view fits the drawing on the first render and whenever the set of
 * nodes changes; a drag pans, two fingers or the wheel with Ctrl or Cmd
 * zoom, and the toolbar zooms in, out and back to the whole.
 *
 * Every node is a button named by its label and detail: a click or Space
 * selects it, a double click or Enter opens it (`onOpen`, to drill down;
 * without it Enter selects). The drawing is one Tab stop and the arrow keys move to the nearest node
 * that way; Escape and a click on the empty ground clear the selection. An
 * edge is selected by a click on it and shows its label while it is, at the
 * place along the edge that covers no node and no name. The keyboard and a
 * screen reader do not reach the edges, so a product lists them beside the
 * drawing: a table of the traffic, or the selected node's connections in a
 * panel. Once
 * any node or edge is `marked`, the others are dimmed, so a path reads on
 * its own.
 *
 * Children are one optional slot, `NetworkGraphLegend`, under the drawing.
 */
export function NetworkGraph({
  nodes,
  edges,
  label,
  selected,
  onSelect,
  onOpen,
  height = 520,
  zoomInLabel,
  zoomOutLabel,
  fitLabel,
  onUp,
  upLabel,
  className,
  children,
}: {
  nodes: NetworkGraphNode[];
  edges: NetworkGraphEdge[];
  /** The accessible name of the drawing. */
  label: string;
  /** The id of the selected node or edge. */
  selected?: string;
  /** A node or edge was picked, or the selection was cleared (both `undefined`). */
  onSelect?: (id: string | undefined, target: NetworkGraphTarget | undefined) => void;
  /** A node was opened, to drill down into it. */
  onOpen?: (nodeId: string) => void;
  /** The drawing's height in pixels; its width is the container's. */
  height?: number;
  zoomInLabel: string;
  zoomOutLabel: string;
  /** Names the button that fits the whole graph into view. */
  fitLabel: string;
  /**
   * Goes back up to the level above, such as from a zone's networks to the zones: a button first in the controls,
   * shown only with `upLabel`, its name.
   */
  onUp?: () => void;
  upLabel?: string;
  className?: string;
  /** `NetworkGraphLegend`, optional. */
  children?: ReactNode;
}) {
  const [legend] = takeSlot(children, NetworkGraphLegend);
  const [frame, width] = useWidth<HTMLDivElement>();
  // Nothing is drawn before the frame is measured, on the server never: no layout either.
  const measured = width > 0;
  const shown = useMemo(() => drawnEdges(nodes, edges), [nodes, edges]);
  const key = layoutKey(nodes, shown);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the layout depends only on what its key names
  const placed = useMemo(() => (measured ? layoutGraph(nodes, shown) : new Map<string, Placed>()), [key, measured]);
  const box = useMemo(() => boundsOf(placed.values()), [placed]);
  const radii = useMemo(() => radiiOf(nodes), [nodes]);
  const widths = useMemo(() => widthsOf(shown), [shown]);
  const lanes = useMemo(() => lanesOf(shown), [shown]);
  const nodeKey = useMemo(
    () =>
      nodes
        .map((node) => node.id)
        .sort()
        .join("\u0000"),
    [nodes],
  );
  const { ref, view, show, fit, wasDrag, handlers } = usePanZoom(box, width, height, nodeKey);
  const [focused, setFocused] = useState<string | undefined>();
  const svg = useRef<SVGSVGElement | null>(null);
  // Whether the last press was a pointer's: only the keyboard's focus is followed, since a pointer's would move the
  // node between the two clicks of a double click.
  const pointing = useRef(false);
  useEffect(() => {
    const keyed = () => {
      pointing.current = false;
    };
    document.addEventListener("keydown", keyed, true);
    return () => document.removeEventListener("keydown", keyed, true);
  }, []);

  const scale = Math.min(1, Math.max(MIN_SHAPE_SCALE, view.k));
  const drawn = useMemo(() => {
    const points = new Map<string, { x: number; y: number; r: number }>();
    for (const [id, p] of placed)
      points.set(id, { x: p.x * view.k + view.x, y: p.y * view.k + view.y, r: (radii.get(id) ?? p.r) * scale });
    return points;
  }, [placed, radii, view, scale]);

  const anyMarked = nodes.some((node) => node.marked) || shown.some((edge) => edge.marked);
  const ids = new Set(nodes.map((node) => node.id));
  const active = focused && ids.has(focused) ? focused : selected && ids.has(selected) ? selected : nodes[0]?.id;

  const select = (id: string | undefined, target: NetworkGraphTarget | undefined) => onSelect?.(id, target);
  const latest = useRef({ select, selected, onOpen, drawn, view, width, height, show, wasDrag });
  useLayoutEffect(() => {
    latest.current = { select, selected, onOpen, drawn, view, width, height, show, wasDrag };
  });

  const onNodeClick = useCallback((event: MouseEvent<SVGGElement>, id: string) => {
    event.stopPropagation();
    if (!latest.current.wasDrag(event)) latest.current.select(id, "node");
  }, []);
  const onEdgeClick = useCallback((event: MouseEvent<SVGGElement>, id: string) => {
    event.stopPropagation();
    if (!latest.current.wasDrag(event)) latest.current.select(id, "edge");
  }, []);
  const onNodeOpen = useCallback((id: string) => latest.current.onOpen?.(id), []);
  const onNodeFocus = useCallback((id: string) => {
    setFocused(id);
    const { drawn, view, width, height, show } = latest.current;
    const point = drawn.get(id);
    // A press stops at most the one focus it causes; a later focus without a key (a screen reader's) is followed.
    const pressed = pointing.current;
    pointing.current = false;
    const outside =
      !pressed &&
      point &&
      (point.x < FOLLOW_MARGIN ||
        point.x > width - FOLLOW_MARGIN ||
        point.y < FOLLOW_MARGIN ||
        point.y > height - FOLLOW_MARGIN);
    if (outside) show(centreOn(view, (point.x - view.x) / view.k, (point.y - view.y) / view.k, width, height));
  }, []);
  const onNodeKey = useCallback((event: KeyboardEvent<SVGGElement>, id: string) => {
    // With a modifier a key is the browser's: Alt with an arrow goes back a page.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { onOpen, select, selected } = latest.current;
    const direction = KEYS[event.key];
    if (direction) {
      event.preventDefault();
      const next = nextInDirection(id, direction, latest.current.drawn);
      if (next) svg.current?.querySelector<SVGGElement>(`[data-node="${CSS.escape(next)}"]`)?.focus();
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (onOpen) onOpen(id);
      else select(id, "node");
    } else if (event.key === " ") {
      event.preventDefault();
      select(id, "node");
    } else if (event.key === "Escape" && selected !== undefined) {
      event.preventDefault();
      select(undefined, undefined);
    }
  }, []);

  const selectedEdge = shown.find((edge) => edge.id === selected);
  const fonts = useFontLoads();
  const edgeLabel = useMemo(() => {
    void fonts; // The labels are measured in the faces loaded so far.
    const at = selectedEdge?.label ? endsIn(drawn, lanes, selectedEdge) : null;
    return at && selectedEdge?.label ? edgeLabelAt(selectedEdge.label, at, nodes, drawn, focused) : undefined;
  }, [selectedEdge, nodes, drawn, lanes, focused, fonts]);
  const labelled = useMemo(() => {
    void fonts;
    return labelledNodes(nodes, drawn, selected, focused, edgeLabel?.box);
  }, [nodes, drawn, selected, focused, edgeLabel, fonts]);
  const labelKey = JSON.stringify([
    nodes.filter((node) => labelled.has(node.id)).map((node) => [node.id, node.label, node.detail]),
    edgeLabel && selectedEdge?.label,
  ]);

  // A label stands on a ground of the surface's colour as wide as its text, so a line behind it never touches it.
  useLayoutEffect(() => {
    for (const ground of svg.current?.querySelectorAll<SVGRectElement>("rect[data-measure]") ?? []) {
      const texts = [...(ground.parentElement?.querySelectorAll("text") ?? [])].map((text) => text.getBBox());
      if (texts.length === 0) continue;
      const left = Math.min(...texts.map((b) => b.x));
      const top = Math.min(...texts.map((b) => b.y));
      const right = Math.max(...texts.map((b) => b.x + b.width));
      const bottom = Math.max(...texts.map((b) => b.y + b.height));
      ground.setAttribute("x", String(left - 4));
      ground.setAttribute("y", String(top - 1));
      ground.setAttribute("width", String(right - left + 8));
      ground.setAttribute("height", String(bottom - top + 2));
    }
  }, [labelKey, width]);

  const order = (node: NetworkGraphNode) => (node.id === selected ? 3 : node.marked ? 2 : anyMarked ? 0 : 1);
  const layered = [...nodes].sort((a, b) => order(a) - order(b));

  return (
    <div ref={frame} className={cx("di-netgraph", className)}>
      <Toolbar className="di-netgraph-controls">
        {onUp && upLabel ? (
          <Button variant="ghost" size="sm" iconOnly aria-label={upLabel} title={upLabel} onClick={onUp}>
            <ArrowUpLeft aria-hidden />
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={zoomInLabel}
          title={zoomInLabel}
          disabled={!canZoomIn(view)}
          onClick={() => show(zoomAt(view, ZOOM_STEP, width / 2, height / 2))}
        >
          <ZoomIn aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={zoomOutLabel}
          title={zoomOutLabel}
          disabled={!canZoomOut(view)}
          onClick={() => show(zoomAt(view, 1 / ZOOM_STEP, width / 2, height / 2))}
        >
          <ZoomOut aria-hidden />
        </Button>
        <Button variant="ghost" size="sm" iconOnly aria-label={fitLabel} title={fitLabel} onClick={fit}>
          <Maximize2 aria-hidden />
        </Button>
      </Toolbar>
      <svg
        ref={(element) => {
          svg.current = element;
          ref(element);
        }}
        className="di-netgraph-plot"
        role="group"
        aria-label={label}
        width={width}
        height={height}
        {...handlers}
        onPointerDownCapture={() => {
          pointing.current = true;
        }}
        onClick={(event) => {
          if (!wasDrag(event) && selected !== undefined) select(undefined, undefined);
        }}
      >
        {width > 0 ? (
          <>
            <g className="di-netgraph-edges">
              {shown.map((edge) => {
                const at = endsIn(drawn, lanes, edge);
                return at ? (
                  <GraphEdge
                    key={edge.id}
                    edge={edge}
                    ends={at}
                    width={widths.get(edge.id) ?? 1}
                    selected={edge.id === selected}
                    dimmed={anyMarked && !edge.marked && edge.id !== selected}
                    onClick={onEdgeClick}
                  />
                ) : null;
              })}
            </g>
            <g className="di-netgraph-nodes">
              {layered.map((node) => {
                const point = drawn.get(node.id);
                return point ? (
                  <GraphNode
                    key={node.id}
                    node={node}
                    x={point.x}
                    y={point.y}
                    r={point.r}
                    selected={node.id === selected}
                    dimmed={anyMarked && !node.marked && node.id !== selected}
                    active={node.id === active}
                    onClick={onNodeClick}
                    onDoubleClick={onNodeOpen}
                    onKeyDown={onNodeKey}
                    onFocus={onNodeFocus}
                  />
                ) : null;
              })}
            </g>
            <g className="di-netgraph-labels" aria-hidden>
              {layered
                .filter((node) => labelled.has(node.id))
                .map((node) => {
                  const point = drawn.get(node.id);
                  return point ? (
                    <NodeLabel
                      key={node.id}
                      node={node}
                      x={point.x}
                      y={point.y}
                      r={point.r}
                      selected={node.id === selected}
                      dimmed={anyMarked && !node.marked && node.id !== selected}
                      side={labelled.get(node.id)}
                    />
                  ) : null;
                })}
            </g>
            <g className="di-netgraph-alerts" aria-hidden>
              {shown.map((edge) => {
                const at = edge.tone === "danger" ? endsIn(drawn, lanes, edge) : null;
                return at ? (
                  <g
                    key={edge.id}
                    className={cx(
                      "di-netgraph-edge is-danger",
                      anyMarked && !edge.marked && edge.id !== selected && "is-dimmed",
                    )}
                  >
                    <DangerMark {...dangerMarkAt(at, nodes, drawn, labelled, edgeLabel?.box)} />
                  </g>
                ) : null;
              })}
            </g>
            {selectedEdge?.label && edgeLabel ? <EdgeLabel at={edgeLabel} text={selectedEdge.label} /> : null}
          </>
        ) : null}
      </svg>
      {legend}
    </div>
  );
}

/** A mark the legend explains: a kind of node, a ring or outline a node carries, or a kind of edge. */
export type NetworkGraphLegendMark =
  | "gateway"
  | "group"
  | "host"
  | "external"
  | "folded"
  | "hub"
  | "danger"
  | "fresh"
  | "edge"
  | "edge-danger"
  | "edge-fresh";

const SWATCH = 16;

function LegendSwatch({ mark }: { mark: NetworkGraphLegendMark }) {
  const c = SWATCH / 2;
  const kind = mark === "gateway" || mark === "group" || mark === "external" || mark === "folded" ? mark : "host";
  const node = !mark.startsWith("edge");
  return (
    <svg className="di-netgraph-swatch" width={SWATCH} height={SWATCH} viewBox={`0 0 ${SWATCH} ${SWATCH}`} aria-hidden>
      {node ? (
        <g
          className={cx(
            "di-netgraph-node",
            `is-${kind}`,
            mark === "danger" && "is-danger",
            mark === "fresh" && "is-fresh",
          )}
          transform={`translate(${mark === "folded" ? c - 2 : c} ${mark === "folded" ? c + 2 : c})`}
        >
          {mark === "hub" ? <circle className="di-netgraph-hub" r={6.5} /> : null}
          <NodeShape kind={kind} r={mark === "hub" ? 3.5 : mark === "host" || mark === "danger" ? 4 : 5.5} />
          {mark === "danger" ? <DangerMark x={4} y={-4} scale={0.7} /> : null}
        </g>
      ) : (
        <g
          className={cx("di-netgraph-edge", mark === "edge-danger" && "is-danger", mark === "edge-fresh" && "is-fresh")}
        >
          <line className="di-netgraph-edge-line" x1={1} y1={c} x2={SWATCH - 1} y2={c} />
          {mark === "edge-danger" ? <DangerMark x={c} y={c} scale={0.7} /> : null}
        </g>
      )}
    </svg>
  );
}

/**
 * What the marks of the graph mean, under the drawing. Pass only the marks
 * the caller's graph uses, each with its word.
 */
export function NetworkGraphLegend({ entries }: { entries: { mark: NetworkGraphLegendMark; label: string }[] }) {
  return (
    <ul className="di-netgraph-legend">
      {entries.map((entry) => (
        <li key={entry.mark} className="di-netgraph-legend-entry">
          <LegendSwatch mark={entry.mark} />
          <span>{entry.label}</span>
        </li>
      ))}
    </ul>
  );
}
