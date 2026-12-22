import { memo, type DragEvent, type KeyboardEvent } from "react";
import { CircleExclamationPoint, Ellipsis } from "lucide-react";
import { Button } from "../../../actions/Button";
import { Menu, MenuItem, MenuSubmenu } from "../../../actions/Menu";
import { Icon } from "../../../text/Icon";
import { StatusPill, type StatusTone } from "../../../status/StatusPill";
import { cx } from "../../../../internal/cx";
import type { FlowEditorLabels } from "../labels";
import type { FlowPlace, FlowStepState, FlowTrigger } from "../layout/steps";
import { NODE_H, NODE_W } from "../layout/flowLayout";

const TONE: Record<FlowStepState, StatusTone> = {
  waiting: "neutral",
  running: "recorded",
  done: "ok",
  failed: "danger",
  skipped: "neutral",
};

/** A place a step can go from its menu, with the words that name it. */
export type MoveTarget = { place: FlowPlace; label: string };

export type FlowNodeProps = {
  step: FlowTrigger;
  /** The node's centre in the frame, and the zoom it is drawn at. */
  x: number;
  y: number;
  k: number;
  /** The centre in layout units, which the frame follows the keyboard's focus by. */
  lx: number;
  ly: number;
  selected: boolean;
  labels: FlowEditorLabels;
  /** Where the menu moves the step; absent for the trigger or a flow that cannot be changed, filled while the menu is open. */
  moves?: { up?: FlowPlace; down?: FlowPlace; branches: MoveTarget[] };
  menuOpen: boolean;
  onMenuOpenChange: (id: string, open: boolean) => void;
  onMove: (id: string, to: FlowPlace) => void;
  onSelect: (id: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>, id: string) => void;
  onDragStart?: (event: DragEvent<HTMLDivElement>, id: string) => void;
  onDragEnd?: () => void;
};

/**
 * One step: a button that selects it, named by its title, kind, state and
 * problem in that order, dragged to move it; beside it the menu that moves it without a drag.
 */
export const FlowNode = memo(function FlowNode({
  step,
  x,
  y,
  k,
  lx,
  ly,
  selected,
  labels,
  moves,
  menuOpen,
  onMenuOpenChange,
  onMove,
  onSelect,
  onKeyDown,
  onDragStart,
  onDragEnd,
}: FlowNodeProps) {
  const move = (to: FlowPlace | undefined) => {
    onMenuOpenChange(step.id, false);
    if (to) onMove(step.id, to);
  };
  return (
    <div
      className={cx(
        "di-flow-node",
        step.state && `is-${step.state}`,
        step.problem && "has-problem",
        selected && "is-selected",
      )}
      style={{
        left: x,
        top: y,
        width: NODE_W,
        height: NODE_H,
        transform: `translate(-50%, -50%) scale(${k})`,
      }}
      data-x={lx}
      data-y={ly}
    >
      <div
        className="di-flow-node-body"
        role="button"
        tabIndex={0}
        aria-pressed={selected}
        title={step.problem}
        data-flow-node={step.id}
        draggable={onDragStart ? true : undefined}
        onClick={() => onSelect(step.id)}
        onKeyDown={(event) => onKeyDown(event, step.id)}
        onDragStart={onDragStart ? (event) => onDragStart(event, step.id) : undefined}
        onDragEnd={onDragEnd}
      >
        {/* The name is read from the content in this order: title, kind, state, problem; the grid places them. */}
        <span className="di-flow-node-title" title={step.title}>
          {step.title}
        </span>
        <span className="di-flow-node-kind">{step.kindLabel}</span>
        {step.state ? (
          <span className="di-flow-node-state">
            <StatusPill tone={TONE[step.state]} dot={step.state !== "skipped"}>
              {labels.states[step.state]}
            </StatusPill>
          </span>
        ) : null}
        {step.problem ? (
          <span className="di-flow-node-problem">
            <Icon size={16} label={`${labels.problem}: ${step.problem}`}>
              <CircleExclamationPoint />
            </Icon>
          </span>
        ) : null}
      </div>
      {moves ? (
        <div className="di-flow-node-actions">
          <Menu
            open={menuOpen}
            onOpenChange={(open) => onMenuOpenChange(step.id, open)}
            label={labels.actions(step.title)}
            align="start"
            trigger={(props) => (
              <Button {...props} variant="ghost" size="sm" iconOnly aria-label={labels.actions(step.title)}>
                <Ellipsis aria-hidden />
              </Button>
            )}
          >
            <MenuItem disabled={!moves.up} onSelect={() => move(moves.up)} shortcut="Alt+ArrowUp" shortcutLabel="Alt+↑">
              {labels.moveUp}
            </MenuItem>
            <MenuItem
              disabled={!moves.down}
              onSelect={() => move(moves.down)}
              shortcut="Alt+ArrowDown"
              shortcutLabel="Alt+↓"
            >
              {labels.moveDown}
            </MenuItem>
            <MenuSubmenu label={labels.moveToBranch} backLabel={labels.back} disabled={moves.branches.length === 0}>
              {moves.branches.map((target) => (
                <MenuItem key={target.place.branch ?? ""} onSelect={() => move(target.place)}>
                  {target.label}
                </MenuItem>
              ))}
            </MenuSubmenu>
          </Menu>
        </div>
      ) : null}
    </div>
  );
});
