import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import { Maximize2, Plus, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "../../actions/Button";
import { Toolbar, ToolbarEnd } from "../../actions/Toolbar";
import { cx } from "../../../internal/cx";
import { useWidth } from "../../../internal/useWidth";
import {
  canZoomIn,
  canZoomOut,
  centreOn,
  fitView,
  nextInDirection,
  usePanZoom,
  zoomAt,
  ZOOM_STEP,
  type Direction,
} from "../view";
import { flowEditorLabels, type FlowEditorLabels } from "./labels";
import { COLUMN, layoutFlow, type PlacedDrop, type PlacedNode } from "./layout/flowLayout";
import {
  canMoveTo,
  listsOf,
  moveFlowStep,
  placeOf,
  type FlowKind,
  type FlowList,
  type FlowPlace,
  type FlowStep,
  type FlowTrigger,
} from "./layout/steps";
import { DropPoint } from "./marks/DropPoint";
import { FlowNode, type MoveTarget } from "./marks/FlowNode";
import "./FlowEditor.css";

export { flowEditorLabels, type FlowEditorLabels } from "./labels";
export {
  addFlowStep,
  moveFlowStep,
  type FlowBranch,
  type FlowKind,
  type FlowPlace,
  type FlowStep,
  type FlowStepState,
  type FlowTrigger,
} from "./layout/steps";

/**
 * A flow opens at its own size, so its text reads as the page's; a longer or wider one shows its top and is panned.
 * "Show all" shrinks it into the frame, and never spreads a small one.
 */
const FIT = 1;
/** How far inside the frame a focused node or drop point has to stay before the view follows it. */
const FOLLOW_MARGIN = 48;

const KEYS: Record<string, Direction> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

/** The moves of a step whose menu is closed. */
const NOWHERE: { branches: MoveTarget[] } = { branches: [] };

/** What is being dragged: a kind from the palette, or a placed step. */
type Dragged = { kind: string } | { step: string };

// A press on a control or a draggable mark acts on it; only the ground pans.
const still = (target: Element) => target.closest("button, [role=button], [draggable=true], [role=menu]") !== null;

const listName = (list: FlowList, labels: FlowEditorLabels) =>
  list.owner ? labels.branchOf(list.owner.step.title, list.owner.label) : labels.mainFlow;

/** An add or move asked of the caller, waiting for the steps it comes back as. */
type Pending =
  | { kind: "move"; id: string; branch: string | undefined; index: number; focus: boolean }
  | { kind: "add"; at: FlowPlace; before: Set<string> };

/**
 * The step a pending add or move made, where it now stands: a moved step at
 * the place it was sent to, or a step new to the flow at the place of the
 * add. Null when the steps show no such change.
 */
function settled(asked: Pending, steps: FlowStep[]): { step: FlowStep; list: FlowList; index: number } | null {
  if (asked.kind === "move") {
    const now = placeOf(steps, asked.id);
    if (!now || now.list.branch !== asked.branch || now.index !== asked.index) return null;
    return { step: now.list.steps[now.index]!, list: now.list, index: now.index };
  }
  const list = listsOf(steps).find((l) => l.branch === asked.at.branch);
  if (!list) return null;
  const index = Math.min(list.steps.length - 1, Math.max(0, asked.at.index));
  const step = list.steps[index];
  return step && !asked.before.has(step.id) ? { step, list, index } : null;
}

/**
 * A flow of steps, drawn from top to bottom: a trigger, then the steps in
 * order; a step with branches (a condition, a parallel step) forks into
 * columns side by side, which join again under it. The layout comes from
 * the tree of steps alone, the same tree always lands in the same places,
 * and branches nest as deep as the caller's data does. It opens at its
 * own size, showing the top of a long flow, and moves as `NetworkGraph`
 * does: a drag on the ground pans, two fingers or the wheel with Ctrl or
 * Cmd zoom, the toolbar zooms and shows the whole flow. An added or moved
 * step leaves the view where it is.
 *
 * The caller owns the steps: each change is a callback, and the flow shows
 * what comes back. `onAdd` draws a drop point before, between and after
 * the steps of every list; a kind from the palette (`kinds`) is dragged
 * onto one, or its button opens the kinds to add there; a press on a kind
 * in the palette adds it at the end. `onMove` lets a
 * step be dragged onto a drop point; its menu moves it up, down or to the
 * end of another branch, and Alt with an arrow up or down does the same
 * from the keyboard. `moveFlowStep` and `addFlowStep` apply a change to a
 * tree of `FlowStep`s. Once the steps come back with the change, a polite
 * live region says where the step now stands, and a step moved from the
 * keyboard keeps the focus; a change the caller did not make is not
 * announced. Without either callback it is a run's view: each
 * step shows its `state` and nothing moves.
 *
 * Every step is a button named by its title, kind, state and problem: a
 * click, Enter or Space selects it (`onSelect`), and the arrow keys move
 * to the nearest step that way. A step's `problem` draws a mark and is
 * read in its name. On a phone the caller shows the steps as a list
 * instead; the drawing is for the desk.
 */
export function FlowEditor({
  steps,
  trigger,
  label,
  kinds = [],
  selected,
  onSelect,
  onAdd,
  onMove,
  height = 560,
  labels = flowEditorLabels.en,
  className,
}: {
  steps: FlowStep[];
  /** What starts the flow, drawn first; it is selected like a step and never moved. */
  trigger?: FlowTrigger;
  /** The accessible name of the drawing. */
  label: string;
  /** The kinds a step can be: the palette, and the menu of every drop point. */
  kinds?: FlowKind[];
  /** The id of the selected step or trigger. */
  selected?: string;
  onSelect?: (stepId: string) => void;
  /** A kind was dropped or chosen at a place. Shows the drop points. */
  onAdd?: (kind: string, at: FlowPlace) => void;
  /** A step was moved to a place, named among the steps as they are before the move. Lets steps be dragged and moved from their menu. */
  onMove?: (stepId: string, to: FlowPlace) => void;
  /** The drawing's height in pixels; its width is the container's. */
  height?: number;
  /** The words, in the reader's language: `flowEditorLabels.en`, `.de` or `.es`, or the product's own. */
  labels?: FlowEditorLabels;
  className?: string;
}) {
  const adding = onAdd !== undefined && kinds.length > 0;
  const layout = useMemo(
    () => layoutFlow(steps, trigger, adding || onMove !== undefined),
    [steps, trigger, adding, onMove],
  );
  const lists = useMemo(() => listsOf(steps), [steps]);
  const [frame, width] = useWidth<HTMLDivElement>();
  // One key for every state of the flow: an added or moved step leaves the view where the reader put it.
  const { ref, view, show, handlers } = usePanZoom<HTMLDivElement>(layout.box, width, height, "flow", {
    maxFit: FIT,
    minFit: FIT,
    still,
  });
  const plot = useRef<HTMLDivElement | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [dragged, setDragged] = useState<Dragged | null>(null);
  const [over, setOver] = useState<string | null>(null);
  // Whether the last press was a pointer's: only the keyboard's focus is followed, as in `NetworkGraph`.
  const pointing = useRef(false);
  useEffect(() => {
    const keyed = () => {
      pointing.current = false;
    };
    document.addEventListener("keydown", keyed, true);
    return () => document.removeEventListener("keydown", keyed, true);
  }, []);

  const centres = useMemo(() => new Map(layout.nodes.map((node) => [node.id, node])), [layout]);
  const at = (lx: number, ly: number) => ({ x: lx * view.k + view.x, y: ly * view.k + view.y });

  const movesOf = useCallback(
    (id: string) => {
      if (!onMove) return undefined;
      const from = placeOf(steps, id);
      if (!from) return undefined;
      const { list, index } = from;
      const branches: MoveTarget[] = lists
        .filter((other) => other.branch !== list.branch && !other.within.includes(id))
        .map((other) => ({
          place: { branch: other.branch, index: other.steps.length },
          label: listName(other, labels),
        }));
      return {
        up: index > 0 ? { branch: list.branch, index: index - 1 } : undefined,
        down: index < list.steps.length - 1 ? { branch: list.branch, index: index + 2 } : undefined,
        branches,
      };
    },
    [onMove, steps, lists, labels],
  );

  const latest = useRef({ steps, onSelect, onAdd, onMove, movesOf, centres });
  useLayoutEffect(() => {
    latest.current = { steps, onSelect, onAdd, onMove, movesOf, centres };
  });

  const focusNode = (id: string) =>
    plot.current?.querySelector<HTMLElement>(`[data-flow-node="${CSS.escape(id)}"]`)?.focus();
  // What the last add or move asked for. The next change of the steps settles it: only a step that landed where it
  // was sent is announced (WCAG 4.1.3) and, moved from the keyboard, keeps the focus, though its element moves in the
  // document. A change the caller ignored or made otherwise is dropped there, so it never pulls the focus later.
  const pending = useRef<Pending | null>(null);
  const live = useRef<HTMLSpanElement | null>(null);
  useLayoutEffect(() => {
    const asked = pending.current;
    pending.current = null;
    const landed = asked ? settled(asked, steps) : null;
    if (!asked || !landed) return;
    const say = asked.kind === "move" ? labels.moved : labels.added;
    if (live.current)
      live.current.textContent = say(landed.step.title, landed.index + 1, listName(landed.list, labels));
    const focused = document.activeElement?.closest("[data-flow-node]")?.getAttribute("data-flow-node");
    if (asked.kind === "move" && asked.focus && focused !== landed.step.id) focusNode(landed.step.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- settles on a change of the steps only
  }, [steps]);
  const requestMove = useCallback((id: string, to: FlowPlace, focus: boolean) => {
    const { steps, onMove } = latest.current;
    const expected = placeOf(moveFlowStep(steps, id, to), id);
    pending.current = expected
      ? { kind: "move", id, branch: expected.list.branch, index: expected.index, focus }
      : null;
    onMove?.(id, to);
  }, []);
  const requestAdd = useCallback((kind: string, at: FlowPlace) => {
    const { steps, onAdd } = latest.current;
    const before = new Set(listsOf(steps).flatMap((list) => list.steps.map((step) => step.id)));
    pending.current = { kind: "add", at, before };
    onAdd?.(kind, at);
  }, []);

  const onSelectNode = useCallback((id: string) => latest.current.onSelect?.(id), []);
  const onMoveNode = useCallback((id: string, to: FlowPlace) => requestMove(id, to, false), [requestMove]);
  const onNodeKey = useCallback(
    (event: KeyboardEvent<HTMLDivElement>, id: string) => {
      if (event.ctrlKey || event.metaKey) return;
      const direction = KEYS[event.key];
      if (direction && event.altKey) {
        const moves = latest.current.movesOf(id);
        const to = direction === "up" ? moves?.up : direction === "down" ? moves?.down : undefined;
        if (!to) return;
        event.preventDefault();
        requestMove(id, to, true);
      } else if (direction) {
        event.preventDefault();
        const next = nextInDirection(id, direction, latest.current.centres);
        if (next) focusNode(next);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        latest.current.onSelect?.(id);
      }
    },
    [requestMove],
  );
  const onMenuOpenChange = useCallback((key: string, open: boolean) => {
    setMenu((current) => (open ? key : current === key ? null : current));
  }, []);

  // A focused control the frame does not show well is brought to its middle; the frame itself never scrolls.
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    const pressed = pointing.current;
    pointing.current = false;
    const mark = event.target.closest<HTMLElement>("[data-x]");
    if (pressed || !mark) return;
    const lx = Number(mark.dataset.x);
    const ly = Number(mark.dataset.y);
    const point = at(lx, ly);
    if (
      point.x < FOLLOW_MARGIN ||
      point.x > width - FOLLOW_MARGIN ||
      point.y < FOLLOW_MARGIN ||
      point.y > height - FOLLOW_MARGIN
    )
      show(centreOn(view, lx, ly, width, height));
  };

  const accepts = (place: FlowPlace) => {
    if (!dragged) return undefined;
    return "kind" in dragged ? true : canMoveTo(steps, dragged.step, place);
  };
  const startDrag = useCallback((event: DragEvent<HTMLElement>, what: Dragged, text: string) => {
    event.dataTransfer.setData("text/plain", text);
    event.dataTransfer.effectAllowed = "kind" in what ? "copy" : "move";
    setMenu(null);
    setDragged(what);
  }, []);
  const endDrag = useCallback(() => {
    setDragged(null);
    setOver(null);
  }, []);
  const latestDrag = useRef({ dragged, accepts });
  useLayoutEffect(() => {
    latestDrag.current = { dragged, accepts };
  });
  const onDragOver = useCallback((event: DragEvent<HTMLDivElement>, key: string, place: FlowPlace) => {
    const { dragged, accepts } = latestDrag.current;
    if (!dragged || !accepts(place)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "kind" in dragged ? "copy" : "move";
    setOver(key);
  }, []);
  const onDragLeave = useCallback((key: string) => setOver((current) => (current === key ? null : current)), []);
  const onDrop = useCallback(
    (event: DragEvent<HTMLDivElement>, place: FlowPlace) => {
      const { dragged, accepts } = latestDrag.current;
      event.preventDefault();
      if (dragged && accepts(place)) {
        if ("kind" in dragged) requestAdd(dragged.kind, place);
        else requestMove(dragged.step, place, false);
      }
      endDrag();
    },
    [endDrag, requestAdd, requestMove],
  );
  const onNodeDragStart = useCallback(
    (event: DragEvent<HTMLDivElement>, id: string) => startDrag(event, { step: id }, id),
    [startDrag],
  );

  const nameOfDrop = (drop: PlacedDrop) => {
    const list = lists.find((l) => l.branch === drop.place.branch);
    const before = list?.steps[drop.place.index - 1] ?? (list?.branch === undefined ? trigger : undefined);
    return before ? labels.addAfter(before.title) : labels.addFirst(list ? listName(list, labels) : labels.mainFlow);
  };

  const node = (placed: PlacedNode) => {
    const step = placed.step ?? placed.trigger;
    if (!step) return null;
    const point = at(placed.x, placed.y);
    const menuOpen = menu === `node:${placed.id}`;
    // Where a step can go is asked of the whole flow, so only for the one menu that is open.
    const moves = placed.step && onMove ? (menuOpen ? movesOf(placed.id) : NOWHERE) : undefined;
    return (
      <FlowNode
        key={placed.id}
        step={step}
        x={point.x}
        y={point.y}
        k={view.k}
        lx={placed.x}
        ly={placed.y}
        selected={placed.id === selected}
        labels={labels}
        moves={moves}
        menuOpen={menuOpen}
        onMenuOpenChange={(id, open) => onMenuOpenChange(`node:${id}`, open)}
        onMove={onMoveNode}
        onSelect={onSelectNode}
        onKeyDown={onNodeKey}
        onDragStart={moves ? onNodeDragStart : undefined}
        onDragEnd={moves ? endDrag : undefined}
      />
    );
  };

  const drop = (placed: PlacedDrop) => {
    const point = at(placed.x, placed.y);
    return (
      <DropPoint
        key={`drop:${placed.key}`}
        dropKey={placed.key}
        place={placed.place}
        x={point.x}
        y={point.y}
        k={view.k}
        lx={placed.x}
        ly={placed.y}
        name={nameOfDrop(placed)}
        kinds={adding ? kinds : []}
        labels={labels}
        accepts={accepts(placed.place)}
        over={over === placed.key}
        menuOpen={menu === `drop:${placed.key}`}
        onMenuOpenChange={(key, open) => onMenuOpenChange(`drop:${key}`, open)}
        onAdd={requestAdd}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      />
    );
  };

  const line = (points: { x: number; y: number }[]) =>
    points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x * view.k + view.x} ${p.y * view.k + view.y}`).join(" ");

  return (
    <div ref={frame} className={cx("di-flow", dragged && "is-dragging", className)}>
      <span ref={live} className="di-sr" aria-live="polite" />
      <Toolbar label={adding ? labels.palette : undefined} className="di-flow-controls">
        {adding
          ? kinds.map((kind) => (
              <Button
                key={kind.kind}
                variant="secondary"
                size="sm"
                draggable
                aria-label={labels.addToEnd(kind.label)}
                onClick={() => requestAdd(kind.kind, { index: steps.length })}
                onDragStart={(event) => startDrag(event, { kind: kind.kind }, kind.label)}
                onDragEnd={endDrag}
              >
                <Plus aria-hidden />
                {kind.label}
              </Button>
            ))
          : null}
        <ToolbarEnd>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            aria-label={labels.zoomIn}
            title={labels.zoomIn}
            disabled={!canZoomIn(view)}
            onClick={() => show(zoomAt(view, ZOOM_STEP, width / 2, height / 2))}
          >
            <ZoomIn aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            aria-label={labels.zoomOut}
            title={labels.zoomOut}
            disabled={!canZoomOut(view)}
            onClick={() => show(zoomAt(view, 1 / ZOOM_STEP, width / 2, height / 2))}
          >
            <ZoomOut aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            aria-label={labels.fit}
            title={labels.fit}
            onClick={() => show(fitView(layout.box, width, height, { maxFit: FIT }))}
          >
            <Maximize2 aria-hidden />
          </Button>
        </ToolbarEnd>
      </Toolbar>
      <div
        ref={(element) => {
          plot.current = element;
          ref(element);
        }}
        className="di-flow-plot"
        role="group"
        aria-label={label}
        style={{ height, ["--di-flow-k" as string]: view.k }}
        {...handlers}
        onPointerDownCapture={() => {
          pointing.current = true;
        }}
        onFocus={onFocus}
        onScroll={(event) => {
          event.currentTarget.scrollTop = 0;
          event.currentTarget.scrollLeft = 0;
        }}
      >
        {width > 0 ? (
          <>
            <svg className="di-flow-lines" width={width} height={height} aria-hidden>
              {layout.lines.map((points, i) => (
                <path key={i} className="di-flow-line" d={line(points)} />
              ))}
              {layout.joins.map((join, i) => {
                const point = at(join.x, join.y);
                return (
                  <circle key={i} className="di-flow-join" cx={point.x} cy={point.y} r={3 * Math.min(1, view.k)} />
                );
              })}
            </svg>
            {layout.labels.map((branch) => {
              const point = at(branch.x, branch.y);
              return (
                <span
                  key={branch.id}
                  className="di-flow-branch"
                  title={branch.text}
                  style={{
                    left: point.x,
                    top: point.y,
                    maxWidth: COLUMN,
                    transform: `translate(-50%, -50%) scale(${view.k})`,
                  }}
                >
                  {branch.text}
                </span>
              );
            })}
            {layout.order.map((item) => ("place" in item ? drop(item) : node(item)))}
          </>
        ) : null}
      </div>
    </div>
  );
}
