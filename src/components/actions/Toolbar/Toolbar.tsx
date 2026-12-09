import { Children, isValidElement, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { cx } from "../../../internal/cx";
import { takeSlot } from "../../../internal/slots";
import { useKeyboardInset } from "../../../internal/useKeyboardInset";
import { useListBarHeight } from "../../../internal/useListBarHeight";
import { ToolbarEnd, ToolbarNote, ToolbarSelection } from "./ToolbarParts";
import "./Toolbar.css";

export type ToolbarRole = "group" | "region";

export type ToolbarProps = {
  /** Names the toolbar for assistive technology: "Filter members", "Actions on the selected assets", "Unsaved changes". */
  label?: string;
  /**
   * `region` for a bar a reader should find again (unsaved changes), `group`
   * otherwise. A label without a role makes a `group`. The search and
   * filters above a list are a `FilterBar`.
   */
  role?: ToolbarRole;
  /**
   * `top` is a bar over a list that stays under the app bar while the list
   * scrolls (the selection bar, or a filter bar with a note under it): it
   * takes the ground of the surface it stands on, so no row shows through,
   * and tells the list's sticky head how tall it is; `bottom` is the band at
   * the foot of the content column while a long form scrolls.
   */
  sticky?: "top" | "bottom";
  /** `bar` draws the row on its own plane: a selection's actions, unsaved changes. */
  frame?: "none" | "bar";
  /**
   * Sets every control at one end: `end` for the buttons that close a form or
   * a block, `start` for the actions a block leads with. On a phone they
   * share the width and wrap; with three or more, the primary takes the
   * first row and the others share the second.
   */
  align?: "start" | "end";
  /**
   * `row` is a table row's quick actions in its last cell: a tighter gap,
   * the frequent ones shown while the row is hovered or holds focus, the
   * last one (the row's menu) always.
   */
  variant?: "default" | "row";
  /** A one-line add form: the first field takes the free width; the row stacks when the toolbar is narrower than 600px. */
  fillFirst?: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * A row of controls: the actions on a selection, unsaved changes, the
 * buttons that close a form, a one-line form, a row's quick actions. One
 * row that wraps, one gap, the trailing group in `ToolbarEnd`.
 *
 * **When to use:** controls that belong together on one line.
 * **When not to:** the search, filters and sort above a list →
 * `FilterBar`; a stack of fields → `Stack variant="form"`; places to go →
 * `Tabs` or `TabNav`; one choice among options → `ChoiceGroup`; a row's
 * full set of actions → `Menu` (beside the quick ones here).
 *
 * **Anatomy:** `ToolbarStatus` (what is selected or unsaved, announced) ·
 * `ToolbarSelection` (select all, clear; Escape clears) · the controls ·
 * `ToolbarEnd` (the trailing group, wherever it is written; `ToolbarAction`
 * is an action there that folds to its icon on a phone) · `ToolbarNote`
 * (one muted line under the row).
 *
 * **Variants:**
 * - selection bar: `label frame="bar" sticky="top"` with `ToolbarStatus`,
 *   `ToolbarSelection` and the actions in `ToolbarEnd`; it takes a sticky
 *   `FilterBar`'s place at the same height (`--di-list-bar-h`), so the list
 *   does not move;
 * - unsaved changes: `label role="region" frame="bar" sticky="bottom"` with
 *   `ToolbarStatus` and Discard (ghost), Save (primary) in `ToolbarEnd`; a
 *   band in the chrome tone across the foot of the content column (fixed
 *   beside the sidebar in `AppShellContent`, which keeps its height free at
 *   the page's end), on a phone the screen's width with the words above the
 *   two buttons; render it only while there are changes;
 * - form end: `align="end"`; a row's quick actions: `variant="row"`;
 * - one-line form: fields and a button; `fillFirst` lets the first field grow.
 *   Fields and their button share the control row, so a button lines up with
 *   the input and an error line under a field does not move it.
 *
 * **Content:** a toolbar is one height. Beside a field every
 * button is `md`, the field's height (a field has no smaller size); `sm` is
 * for a row of buttons alone, such as a table row's actions. One primary at
 * most, the action asked for.
 *
 * **Accessibility:** a `group` (or a `region`) named by `label`.
 * Every control is its own tab stop: it is not an ARIA `toolbar`, which
 * would promise arrow keys between them. The status is a polite live region.
 */
export function Toolbar({
  label,
  role,
  sticky,
  frame = "none",
  align,
  variant = "default",
  fillFirst = false,
  className,
  children,
}: ToolbarProps) {
  const ref = useRef<HTMLDivElement>(null);
  useListBarHeight(ref, sticky === "top");
  useFootBarHeight(ref, sticky === "bottom");
  const [end, withoutEnd] = takeSlot(children, ToolbarEnd);
  const [note, rest] = takeSlot(withoutEnd, ToolbarNote);
  const selecting = Children.toArray(rest).some((child) => isValidElement(child) && child.type === ToolbarSelection);
  const list = sticky === "top" || selecting;
  const row = (
    <div
      ref={ref}
      role={role ?? (label ? "group" : undefined)}
      aria-label={label}
      data-sticky={sticky}
      className={cx(
        "di-toolbar",
        list && "is-list",
        frame === "bar" && "di-surface di-toolbar-bar",
        align && `is-align-${align}`,
        variant === "row" && "is-row",
        fillFirst && "is-fill-first",
        className,
      )}
    >
      {sticky === "bottom" ? <AboveTheKeyboard /> : null}
      {rest}
      {end}
      {note}
    </div>
  );
  return fillFirst ? <div className="di-toolbar-frame">{row}</div> : row;
}

/** The unsaved-changes bar stands above an on-screen keyboard (`--di-keyboard-inset`). */
function AboveTheKeyboard() {
  useKeyboardInset();
  return null;
}

/* The page keeps room for the band at its foot and scrolls a focused field clear of it, so it needs the band's height. */
function useFootBarHeight(ref: RefObject<HTMLDivElement | null>, on: boolean) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const root = el.ownerDocument.documentElement;
    const set = () => root.style.setProperty("--di-foot-bar-h", `${el.offsetHeight}px`);
    set();
    const observer = new ResizeObserver(set);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--di-foot-bar-h");
    };
  }, [ref, on]);
}
