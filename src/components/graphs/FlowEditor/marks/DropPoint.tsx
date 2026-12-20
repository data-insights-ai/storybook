import { memo, type DragEvent } from "react";
import { Plus } from "lucide-react";
import { Button } from "../../../actions/Button";
import { Menu, MenuItem } from "../../../actions/Menu";
import { cx } from "../../../../internal/cx";
import type { FlowEditorLabels } from "../labels";
import type { FlowKind, FlowPlace } from "../layout/steps";
import { DROP_GAP, NODE_W } from "../layout/flowLayout";

export type DropPointProps = {
  dropKey: string;
  place: FlowPlace;
  /** The centre in the frame, and the zoom it is drawn at. */
  x: number;
  y: number;
  k: number;
  /** The centre in layout units. */
  lx: number;
  ly: number;
  /** The add button's name: "Add step after Send mail". */
  name: string;
  kinds: FlowKind[];
  labels: FlowEditorLabels;
  /** While something is dragged: whether it may go here. */
  accepts: boolean | undefined;
  over: boolean;
  menuOpen: boolean;
  onMenuOpenChange: (key: string, open: boolean) => void;
  onAdd: (kind: string, at: FlowPlace) => void;
  onDragOver: (event: DragEvent<HTMLDivElement>, key: string, place: FlowPlace) => void;
  onDragLeave: (key: string) => void;
  onDrop: (event: DragEvent<HTMLDivElement>, place: FlowPlace) => void;
};

/**
 * A place a step can go: on the line between two steps or at the end of a
 * branch. Its button opens the kinds to add there, when there are any; while a kind or a step
 * is dragged, the band round it takes the drop.
 */
export const DropPoint = memo(function DropPoint({
  dropKey,
  place,
  x,
  y,
  k,
  lx,
  ly,
  name,
  kinds,
  labels,
  accepts,
  over,
  menuOpen,
  onMenuOpenChange,
  onAdd,
  onDragOver,
  onDragLeave,
  onDrop,
}: DropPointProps) {
  return (
    <div
      className={cx("di-flow-drop", accepts === true && "is-target", accepts === false && "is-off", over && "is-over")}
      style={{ left: x, top: y, width: NODE_W, height: DROP_GAP, transform: `translate(-50%, -50%) scale(${k})` }}
      data-x={lx}
      data-y={ly}
      data-drop={dropKey}
      onDragOver={(event) => onDragOver(event, dropKey, place)}
      onDragLeave={() => onDragLeave(dropKey)}
      onDrop={(event) => onDrop(event, place)}
    >
      {kinds.length > 0 ? (
        <Menu
          open={menuOpen}
          onOpenChange={(open) => onMenuOpenChange(dropKey, open)}
          label={labels.kindMenu}
          align="start"
          trigger={(props) => (
            <Button {...props} variant="secondary" size="sm" iconOnly aria-label={name} className="di-flow-drop-button">
              <Plus aria-hidden />
            </Button>
          )}
        >
          {kinds.map((kind) => (
            <MenuItem
              key={kind.kind}
              onSelect={() => {
                onMenuOpenChange(dropKey, false);
                onAdd(kind.kind, place);
              }}
            >
              {kind.label}
            </MenuItem>
          ))}
        </Menu>
      ) : null}
    </div>
  );
});
