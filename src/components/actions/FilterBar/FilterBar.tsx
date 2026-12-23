import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { SlidersHorizontal } from "lucide-react";
import { cx } from "../../../internal/cx";
import { takeSlot } from "../../../internal/slots";
import { useListBarHeight } from "../../../internal/useListBarHeight";
import { useMedia } from "../../../internal/useMedia";
import { useFontLoads } from "../../../internal/textWidth";
import { Dialog, DialogFooter } from "../../overlays/Dialog";
import { Stack } from "../../layout/arrange/Stack";
import { Button } from "../Button";
import { fit, phoneWidth, restoreSlack } from "./fit";
import "./FilterBar.css";

/** Where an item is drawn: inline in the bar, or as a field in the sheet. */
export type FilterPlace = "bar" | "sheet";

export type FilterBarItemProps = {
  /** Unique in its bar; it keys the measured width. */
  name: string;
  /** Stays in the bar at every width: the search. */
  keep?: boolean;
  /** Takes the free width, down to `--di-filter-bar-grow-min`: the search. */
  grow?: boolean;
  /** Higher stays longer. Among equals the last written leaves first. */
  priority?: number;
  /** Set to something other than its default; counted on the trigger while it is in the sheet. A sort is never active. */
  active?: boolean;
  /**
   * Draws the control for its place, with the page's own state: in the bar
   * it reads its label, in the sheet it shows it. Ids must differ between
   * the two, because the bar's copy stays mounted behind the sheet. Return
   * `null` for the sheet to leave it out there.
   */
  children: (place: FilterPlace) => ReactNode;
};

export type FilterBarProps = {
  /** Names the bar for assistive technology: "Filter records". */
  label: string;
  /** `search` for the filters of a list (a landmark), `group` for a row of display settings, such as a chart's. */
  role?: "search" | "group";
  /** The trigger and the sheet's title: "Filters". */
  filtersLabel: string;
  /** The word after the count of set filters in the trigger's name: "set" makes "Filters, 2 set". */
  countUnit: string;
  /** The sheet's close button. */
  closeLabel: string;
  /** The sheet's one action, which only closes it: "Done". */
  doneLabel: string;
  /** The sheet's reset, shown with `onClear`: "Clear all". */
  clearLabel?: string;
  /** Filters set in the sheet's own fields (`FilterBarSheet`); folded items that are `active` are added. */
  count?: number;
  /**
   * `complete` draws every item that can fold (all but the `keep` ones,
   * which stay in view) in the sheet, so the sheet alone shows and changes
   * the whole filter; `overflow` draws only the folded ones.
   */
  sheet?: "complete" | "overflow";
  /** Clears every filter of the bar, inline and in the sheet. */
  onClear?: () => void;
  /**
   * `top` stays under the app bar while the list under it scrolls, on the
   * ground of the surface it stands on, and tells the list's sticky head
   * how tall it is.
   */
  sticky?: "top";
  className?: string;
  /**
   * `FilterBarItem`s in the order they read, an optional `FilterBarSheet`
   * and `FilterBarEnd`. Only direct `FilterBarItem` children are items: one
   * inside a fragment or a wrapper component is not seen.
   */
  children: ReactNode;
};

/**
 * One control in a `FilterBar`. It draws nothing itself: the bar reads its
 * props and draws `children` in the bar or in the sheet.
 */
export function FilterBarItem(props: FilterBarItemProps): ReactNode {
  return props.children("bar");
}

/** Fields only the sheet holds, after the items: what a list needs now and then. */
export function FilterBarSheet({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

/**
 * Actions at the bar's end that never fold: the list's one primary action
 * with its `n` key, a "…" menu, Export. Write an action with a label as a
 * `ToolbarAction`, so it folds to its icon on a phone.
 */
export function FilterBarEnd({ children }: { children: ReactNode }) {
  return <div className="di-filter-bar-end">{children}</div>;
}

type Layout = { folded: string[]; phone: boolean };

const focusable = ":is(input, select, button, a[href], textarea)";

const sameLayout = (a: Layout, b: Layout) =>
  a.phone === b.phone && a.folded.length === b.folded.length && a.folded.every((name, i) => name === b.folded[i]);

/**
 * The search, filters and sort above a list, on one row at every width and
 * on the ground of the surface it stands on: no band of its own. As the
 * bar's own width shrinks, its items fold one by one into the sheet behind
 * the Filters trigger — the lowest `priority` first, among equals the last
 * written — and come back in reverse as it grows. Those left keep their
 * order. Below 480px of bar (a phone) only the kept items (the search), the
 * trigger, an icon with the count of set filters, and `FilterBarEnd` stay.
 *
 * **When to use:** search, scope, period, quick views, filters and the sort
 * order above a list or a chart. **When not to:** a selection's actions
 * (the selection bar takes this bar's place), a form's buttons → `Toolbar`.
 *
 * **Anatomy:** `FilterBarItem`s (each draws its control for the bar and the
 * sheet from the page's state, so there is one source of truth): the
 * `SearchField` that grows, then a `FilterSelect` per filter and one for the
 * sort, each a button that names the filter and, once set, its choice
 * ("Severity: High"), and opens a menu of checkmarked
 * choices. Then the trigger with the count of set filters that are not in
 * view, then `FilterBarEnd`. The sheet is a side `Dialog`, on a phone one
 * from the bottom edge: the items as labelled groups ("Show", "Sort by"),
 * then `FilterBarSheet`, then clear and done.
 *
 * **Applying:** everything applies as it changes, in the bar and in the
 * sheet alike; a typed field waits about 300ms after the last key, as the
 * search does. Done only closes the sheet, clear clears. The page keeps no
 * draft.
 *
 * **Behaviour:** the widths are measured in the bar, before the first paint
 * and in the frame after the bar or an item changes size; a folded item
 * returns only with 16px to spare, so a bar on the edge does not flicker,
 * and it is measured at the width it last had in the bar. The bar shrinks
 * with its parent, so in a flex row its parent needs `min-width: 0`. When
 * the focused control folds, focus moves to the trigger; when the trigger
 * goes, to the control that came back.
 *
 * **Accessibility:** a `search` landmark (or a `group`) named by `label`.
 * The trigger is named with its count ("Filters, 2 set"); a set filter's
 * button shows its choice after its name and takes the selection look. The
 * sheet is modal, so a reader meets one copy of a control at a time. On a
 * touch screen every control is the 44px target.
 */
export function FilterBar({
  label,
  role = "search",
  filtersLabel,
  countUnit,
  closeLabel,
  doneLabel,
  clearLabel,
  count = 0,
  sheet = "complete",
  onClear,
  sticky,
  className,
  children,
}: FilterBarProps) {
  const [end, withoutEnd] = takeSlot(children, FilterBarEnd);
  const [fields, rest] = takeSlot(withoutEnd, FilterBarSheet);
  // The items are read by type rather than drawn as children: the bar draws each in a measured cell, or in the sheet.
  const items = Children.toArray(rest).filter(
    (child): child is ReactElement<FilterBarItemProps> => isValidElement(child) && child.type === FilterBarItem,
  );
  const dropped = items.length < Children.toArray(rest).length;
  useEffect(() => {
    if (dropped && typeof process !== "undefined" && process.env.NODE_ENV !== "production")
      console.warn("FilterBar: only direct FilterBarItem, FilterBarSheet and FilterBarEnd children are drawn.");
  }, [dropped]);
  const hasFields = fields.length > 0;
  const bar = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLDivElement>(null);
  const widths = useRef(new Map<string, number>());
  const triggerWidth = useRef(0);
  const refocus = useRef<{ to: "trigger" } | { to: "item"; name: string } | null>(null);
  const [layout, setLayout] = useState<Layout>({ folded: [], phone: false });
  const [open, setOpen] = useState(false);
  const phoneScreen = useMedia("(max-width: 600px)");
  useListBarHeight(bar, sticky === "top");
  const latest = useRef({ items, hasFields, layout });
  useLayoutEffect(() => {
    latest.current = { items, hasFields, layout };
  });
  const names = items.map(({ props }) => `${props.name}:${props.keep ? 1 : 0}:${props.priority ?? 0}`).join("|");

  // What was folded for text in the fallback face is asked again, without the slack that keeps a bar on the edge still.
  const fontLoads = useFontLoads();
  const measuredFor = useRef(fontLoads);
  useLayoutEffect(() => {
    if (measuredFor.current === fontLoads) return;
    measuredFor.current = fontLoads;
    setLayout((prev) => ({ ...prev, folded: [] }));
  }, [fontLoads]);

  const measure = useCallback(() => {
    const element = bar.current;
    if (!element) return;
    const style = getComputedStyle(element);
    const room = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    if (room <= 0) return;
    const { items, hasFields, layout } = latest.current;
    for (const cell of element.querySelectorAll<HTMLElement>(":scope > [data-filter-item]")) {
      const name = cell.dataset.filterItem!;
      widths.current.set(
        name,
        cell.dataset.grow === "true" ? parseFloat(getComputedStyle(cell).minWidth) || 0 : cell.offsetWidth,
      );
    }
    if (trigger.current) triggerWidth.current = trigger.current.offsetWidth;
    const endCell = element.querySelector<HTMLElement>(":scope > .di-filter-bar-end");
    const phone = room < phoneWidth;
    const folded = fit({
      room,
      gap: parseFloat(style.columnGap) || 0,
      items: items.map(({ props }) => ({
        name: props.name,
        width: widths.current.get(props.name) ?? 0,
        keep: props.keep ?? false,
        priority: props.priority ?? 0,
      })),
      trigger: triggerWidth.current,
      end: endCell?.offsetWidth ?? 0,
      triggerAlways: hasFields,
      folded: layout.folded,
      phone,
      slack: restoreSlack,
    });
    const next = { folded, phone };
    if (sameLayout(layout, next)) return;
    const active = document.activeElement;
    const cellOf = (name: string) => element.querySelector(`:scope > [data-filter-item="${CSS.escape(name)}"]`);
    const back = layout.folded.filter((name) => !folded.includes(name));
    if (folded.some((name) => cellOf(name)?.contains(active))) refocus.current = { to: "trigger" };
    else if (trigger.current?.contains(active) && !folded.length && !hasFields && back.length)
      refocus.current = { to: "item", name: back[0] };
    setLayout(next);
  }, []);

  // One observer for the bar's life; what it watches follows the items.
  const observer = useRef<ResizeObserver | null>(null);
  useLayoutEffect(() => {
    let frame = 0;
    // Measured in the next frame, not inside the callback: a fold changes heights the page's own observers watch.
    const watcher = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    observer.current = watcher;
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(frame);
      observer.current = null;
    };
  }, [measure]);

  useLayoutEffect(() => {
    const element = bar.current;
    const watcher = observer.current;
    if (!element || !watcher) return;
    const target = refocus.current;
    refocus.current = null;
    if (target?.to === "trigger") trigger.current?.querySelector("button")?.focus();
    if (target?.to === "item")
      element
        .querySelector(`:scope > [data-filter-item="${CSS.escape(target.name)}"]`)
        ?.querySelector<HTMLElement>(focusable)
        ?.focus();
    watcher.disconnect();
    watcher.observe(element);
    for (const child of element.children) watcher.observe(child);
    measure();
  }, [measure, names, hasFields, layout]);

  const folded = new Set(layout.folded);
  const shown = items.filter(({ props }) => !folded.has(props.name));
  const inSheet = items.filter(({ props }) => (sheet === "complete" ? !props.keep : folded.has(props.name)));
  const total = count + items.filter(({ props }) => props.active && folded.has(props.name)).length;
  const needed = hasFields || folded.size > 0;
  const close = () => setOpen(false);
  const wasOpen = useRef(false);
  // After the dialog's own effect: without a trigger to return to, focus goes back to the bar rather than to the page.
  useEffect(() => {
    const active = document.activeElement;
    const lost = !active || active === document.body || active.closest("dialog:not([open])") !== null;
    if (wasOpen.current && !open && !trigger.current && lost)
      bar.current?.querySelector<HTMLElement>(`[data-filter-item] ${focusable}`)?.focus();
    wasOpen.current = open;
  }, [open]);

  return (
    <>
      <div ref={bar} role={role} aria-label={label} data-sticky={sticky} className={cx("di-filter-bar", className)}>
        {shown.map(({ props }) => (
          <div
            key={props.name}
            className="di-filter-bar-item"
            data-filter-item={props.name}
            data-grow={props.grow ? "true" : undefined}
          >
            {props.children("bar")}
          </div>
        ))}
        {needed ? (
          <div ref={trigger} className="di-filter-bar-trigger">
            <Button
              variant="secondary"
              iconOnly={layout.phone}
              aria-label={filtersLabel}
              title={layout.phone ? filtersLabel : undefined}
              badge={total}
              badgeUnit={countUnit}
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <SlidersHorizontal aria-hidden />
              {layout.phone ? null : filtersLabel}
            </Button>
          </div>
        ) : null}
        {end}
      </div>
      <Dialog
        open={open}
        onClose={close}
        title={filtersLabel}
        closeLabel={closeLabel}
        placement={phoneScreen ? "bottom" : "side"}
        size="sm"
        onSubmit={(event) => {
          event.preventDefault();
          close();
        }}
      >
        <Stack variant="form">
          {inSheet.map(({ props }) => {
            const field = props.children("sheet");
            return field === null ? null : (
              <div key={props.name} className="di-filter-bar-field" data-filter-field={props.name}>
                {field}
              </div>
            );
          })}
          {fields}
        </Stack>
        <DialogFooter>
          {onClear && clearLabel ? (
            <Button variant="secondary" onClick={onClear}>
              {clearLabel}
            </Button>
          ) : null}
          <Button type="submit">{doneLabel}</Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
