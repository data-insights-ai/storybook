import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cx } from "../../../internal/cx";
import { FilterBar } from "../../actions/FilterBar";
import { Toolbar } from "../../actions/Toolbar";
import { Checkbox } from "../../forms/choice/Checkbox";
import { SortBar } from "./columns/SortBar";
import { cutColumns, neededWidths, type Given } from "./columns/drawnColumns";
import { byColumn } from "./columns/byColumn";
import { wholeColumns } from "./columns/wholeColumns";
import { widened, type Columns } from "./columns/widened";
import { useFrame } from "./columns/frame";
import { chosenOf, withRows, type RowSelection } from "./selection/selection";
import { useSelecting, type Selecting } from "./selection/useSelecting";
import { takeSlot } from "../../../internal/slots";
import { useAnnounced } from "../../../internal/useAnnounced";
import "./DataTable.css";

/**
 * Many records of one kind, in rows to scan, sort and compare column by
 * column.
 *
 * **When to use:** a register (sources, members, events) of a few to a few
 * hundred rows on one page. **Not** for one record's facts (`FactList`),
 * for a few records read as cards (`RecordCard`), for a list that grows
 * as the reader scrolls (`InfiniteTable`), or for a list beside the record
 * it opens (`Split variant="list"`).
 *
 * **Anatomy:** `FilterBar` (optional) · `TableHead` with one
 * `TableColumn` per column · `TableBody` with `TableRow`s of
 * `TableIndex` and `TableCell`s (`CellLead`, `CellIcon`, `CellStack`
 * inside, `TableSelectCell` before them where rows are chosen), a `TableGroupRow` heading each run of rows that share a value,
 * or `TableEmpty` when nothing matches · `TableFooter`
 * (count, pages).
 *
 * **States:** empty (`TableEmpty` keeps the head; the footer goes, it would only count nothing), the
 * row an open pane shows (`TableRow active`, the only state on a row's
 * leading edge), a failed row (its State column says so, like any other
 * state), loading (`Loading shape="table"` in its
 * place).
 *
 * **Content:** a column head is one or two words; identifiers, times and
 * measured values are `mono`; one link per row, on its name.
 *
 * **Accessibility:** a native `table` with a visually hidden `caption`;
 * sortable heads are buttons with `aria-sort`; Up and Down move between
 * the rows' links.
 *
 * **Selecting rows:** `selection` holds the chosen keys, a
 * `TableSelectColumn` opens the head (all, some or none chosen) and a
 * `TableSelectCell` each row, in the ordinal's place. Shift with a click or
 * the space bar takes every row from the one pressed last; Up and Down move
 * from box to box. A press in the box's cell never opens the row. While rows
 * are chosen the selection bar (`Toolbar` with `ToolbarStatus` and
 * `ToolbarSelection`) takes the `FilterBar`'s place and announces the count;
 * the checked box alone marks a chosen row, since the row's tint says which
 * one the open pane shows. On a phone a stacked row keeps its box at the
 * start of its first line, and the head's box shows its label.
 *
 * The table is a frame. Header, rows and cells are children, so the
 * caller owns the copy and anything that sits in a cell. There is no
 * `rows` prop: the data belongs to the product, not to the table.
 *
 * The table is its own surface, a step above the ground, with no frame
 * of its own: its head and foot sit in the inset tone, its head names
 * each column in mono capitals. Ordinals run down the index column on the
 * left.
 *
 * On another surface (a `Panel`, a `Dialog`, a `RecordCard`, a
 * `Disclosure`, the `SignIn` card) the table drops its own ground and keeps
 * to that surface's content edge, like a button or a field beside it: the
 * head band, rules and row fills start and end there, and the text sits
 * inside them at the cell inset. To run it to the surface's edges instead,
 * all the way, place it in `Panel padded={false}`.
 * A table never reaches part of the way past the content edge.
 *
 * In a narrow frame the grid scrolls sideways and the row's name stays at
 * the inline-start edge while the others pass under it: the first column
 * headed by a word, or the column marked `pinned`, with every column before
 * it (the ordinal, a selection box). A shade on each side that hides columns
 * says there is more.
 * `narrow="stack"` lays each row out as a card instead: unlabelled cells run
 * on and wrap like words, a cell with a `label` takes a line of its own with
 * its column's name in front, and the ordinal keeps the left edge. With
 * `TableHead sortLabel` one button then holds the order in place of the
 * sortable heads, which would stand under each other above the first card.
 */
export function DataTable({
  caption,
  indexed = true,
  narrow = "scroll",
  layout = "auto",
  rowCount,
  maxRows,
  selection,
  className,
  children,
}: {
  /** The accessible name. Always present, visually hidden. */
  caption: string;
  /** The ordinal column. Off for a table that is not a register extract. */
  indexed?: boolean;
  /**
   * What a frame under 600px does. `scroll` keeps the grid and scrolls it;
   * `stack` turns each row into a block, for a table read row by row — a
   * log, a list of events — rather than compared column by column.
   */
  narrow?: "scroll" | "stack";
  /**
   * `measured` takes the column widths from the head and the first rows
   * drawn and keeps them, so a register whose rows come and go while it
   * scrolls (a virtualized list) does not shift its columns with every
   * row rendered. A column only widens, once, for a longer value that
   * arrives later. Measured again when the frame changes width.
   */
  layout?: "auto" | "measured";
  /**
   * How many rows the whole list has, when only some of them are rendered; -1
   * when nobody knows yet. `InfiniteTable` sets it; a screen reader then hears
   * the full size, and each `TableRow` states its place with `rowIndex`. Home
   * and End then scroll the list instead of going to the first and last row drawn.
   */
  rowCount?: number;
  /**
   * Holds the grid in a frame about this many rows tall that scrolls on its
   * own, with the head kept at its top and the footer under it. For a long
   * register inside a page that has more below it (a panel, a dialog); a
   * register that is the page itself lets the page scroll instead.
   */
  maxRows?: number;
  /**
   * The rows chosen for an action, by key: `keys` are the rows shown, in their order. The head then holds a
   * `TableSelectColumn` and each row a `TableSelectCell`, both first.
   */
  selection?: RowSelection;
  className?: string;
  /** A `FilterBar` (or the selection bar, a `Toolbar`, in its place), the grid's `TableHead` and `TableBody`, and `TableFooter`. */
  children: ReactNode;
}) {
  /*
   * The one slot that cannot be placed by CSS: a `<div>` is not allowed
   * inside a `<table>`, so the frame has to pull the toolbar and the
   * footer out of the children and render them around the grid itself.
   * toArray keys each child by its place, so the rows stay as they are when
   * the toolbar comes or goes.
   */
  const toolbar: ReactNode[] = [];
  const grid: ReactNode[] = [];
  const foot: ReactNode[] = [];
  Children.toArray(children).forEach((child) => {
    if (!isValidElement(child)) return void grid.push(child);
    if (child.type === FilterBar || child.type === Toolbar) return void toolbar.push(child);
    if (child.type === TableFooter) return void foot.push(child);
    grid.push(child);
  });

  const fill = fillColumn(grid);
  const rowHeader = rowHeaderColumn(grid);
  const lead = leadColumn(grid);
  const empty = holdsEmpty(grid);
  const sortLabel = narrow === "stack" ? headSortLabel(grid) : "";
  const framed = maxRows !== undefined;
  const stack = narrow === "stack";
  const scroll = useRef<HTMLDivElement>(null);
  const columns = columnSet(grid);
  const selecting = useSelecting(scroll, selection);
  const { overflowing, moreStart, moreEnd, through, offsets, pinEnd } = useFrame(scroll, stack, columns);
  const widths = useMeasuredColumns(scroll, layout === "measured", {
    empty,
    overflowing,
    columns,
  });
  return (
    <div
      className={cx(
        "di-table-wrap",
        stack && "is-stackable",
        sortLabel !== "" && "has-sortbar",
        overflowing && "is-overflowing",
        moreStart && "is-more-start",
        moreEnd && "is-more-end",
        framed && "is-framed",
        className,
      )}
      style={framed ? ({ "--di-table-frame-rows": maxRows } as CSSProperties) : undefined}
    >
      {toolbar.length > 0 ? <div className="di-table-toolbar">{toolbar}</div> : null}
      {sortLabel !== "" && !empty ? <SortBar label={sortLabel} columns={headColumns(grid)} /> : null}
      {/*
        The frame scrolls, not the page. A region that scrolls has to be
        reachable from the keyboard, so it takes a tab stop then, and only
        then: a frame that fits would be a stop that does nothing. A framed
        register always scrolls, so it is always a stop.
      */}
      <div className="di-table-view" style={{ "--di-table-pin-end": `${pinEnd}px` } as CSSProperties}>
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the frame takes the arrow keys for the rows inside it */}
        <div
          ref={scroll}
          className="di-table-scroll"
          tabIndex={overflowing || framed ? 0 : undefined}
          role="region"
          aria-label={caption}
          onKeyDown={(event) => moveBetweenRows(event, rowCount !== undefined)}
        >
          {/* A stacked row is no longer laid out as a table, so it says what it is. */}
          <table
            className={cx("di-table", indexed && "is-indexed", widths && "is-measured")}
            role={stack ? "table" : undefined}
            aria-rowcount={rowCount === undefined || rowCount < 0 ? rowCount : rowCount + 1}
          >
            <caption className="di-sr">{caption}</caption>
            {widths ? (
              <colgroup>
                {widths.map((width, i) => (
                  <col key={i} style={{ width }} />
                ))}
              </colgroup>
            ) : null}
            <SortBarContext.Provider value={sortLabel !== ""}>
              <StackContext.Provider value={stack}>
                <MeasuredContext.Provider value={widths !== undefined}>
                  <LeadColumnContext.Provider value={lead}>
                    <FillColumnContext.Provider value={fill}>
                      <RowHeaderColumnContext.Provider value={rowHeader}>
                        <PinContext.Provider value={{ through, offsets }}>
                          <SelectionContext.Provider value={selecting}>{grid}</SelectionContext.Provider>
                        </PinContext.Provider>
                      </RowHeaderColumnContext.Provider>
                    </FillColumnContext.Provider>
                  </LeadColumnContext.Provider>
                </MeasuredContext.Provider>
              </StackContext.Provider>
            </SortBarContext.Provider>
          </table>
        </div>
        {moreStart ? <span className="di-table-start-shade" aria-hidden="true" /> : null}
      </div>
      {empty ? null : foot}
    </div>
  );
}

/**
 * Up and Down move between rows, Home and End to the first and the last,
 * keeping the column: focus goes to the control in the same place in the
 * next row (its identifier link, its button), so a register reads with the
 * arrows and Enter opens the row. A key a control answered itself (Down opens
 * a menu button's menu), fields and open menus keep their keys, a selection
 * box leads to the next row's that can be pressed, and where
 * only part of the rows is drawn Home and End scroll the list.
 */
function moveBetweenRows(event: KeyboardEvent<HTMLDivElement>, partial: boolean) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!(partial ? ["ArrowDown", "ArrowUp"] : ["ArrowDown", "ArrowUp", "Home", "End"]).includes(event.key)) return;
  const target = event.target as HTMLElement;
  const box = target.matches(selectBox);
  if (!box && target.closest("input, textarea, select, [contenteditable], [role=menu], [role=listbox]")) return;
  const row = target.closest("tbody tr");
  if (!row) return;
  const stops = (r: Element) => (box ? Array.from(r.querySelectorAll<HTMLElement>(selectBox)) : controls(r));
  const rows = Array.from(event.currentTarget.querySelectorAll("tbody tr")).filter((r) => stops(r).length > 0);
  const at = rows.indexOf(row);
  const next =
    event.key === "Home"
      ? rows[0]
      : event.key === "End"
        ? rows[rows.length - 1]
        : rows[at + (event.key === "ArrowDown" ? 1 : -1)];
  if (!next || next === row) return;
  event.preventDefault();
  const column = Math.max(0, stops(row).indexOf(target));
  const into = stops(next);
  const focus = into[Math.min(column, into.length - 1)];
  focus.focus();
  focus.scrollIntoView?.({ block: "nearest" });
}

const selectBox = ".di-table-select input:not(:disabled)";

function controls(row: Element) {
  return Array.from(row.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), summary, [tabindex="0"]'));
}

const StackContext = createContext(false);
/* Whether a `SortBar` takes the sortable heads' place once the rows are stacked. */
const SortBarContext = createContext(false);
const MeasuredContext = createContext(false);
/* Which column fills, and which column a cell is in: the filling column's cells wrap, every other cell keeps its line. */
const FillColumnContext = createContext(-1);
/* The column whose body cells name their row, from its `TableColumn rowHeader`; -1 for none. */
const RowHeaderColumnContext = createContext(-1);
const ColumnContext = createContext(-1);
/* The narrow column the head opens with, so a row that spans the grid can start on the first data column. */
const LeadColumnContext = createContext<LeadColumn | undefined>(undefined);
type LeadColumn = "index" | "select";
const SelectionContext = createContext<Selecting | undefined>(undefined);
/* The last column that stays at the inline start while the grid scrolls, and where each column up to it sticks. */
const PinContext = createContext<{ through: number; offsets?: number[] }>({ through: -1 });

/**
 * A cell's pinned classes and its sticking point: every column up to the pinned one stays, the last of them draws
 * the edge. A cell across columns stays only where all of them do: pinned, it would lie over the ones that scroll.
 */
function usePin(pinned: boolean, span = 1) {
  const column = useContext(ColumnContext);
  const { through, offsets } = useContext(PinContext);
  const end = column + span - 1;
  const pins = (pinned && span === 1) || (column !== -1 && end <= through);
  const last = end === through || (pinned && through === -1);
  const at = pins ? offsets?.[column] : undefined;
  return {
    className: cx(pins && "is-pinned", pins && last && "is-pin-last"),
    style: at === undefined ? undefined : ({ "--di-table-pin-at": `${at}px` } as CSSProperties),
  };
}

function headOf(grid: ReactNode[]) {
  const head = grid.find((child) => isValidElement(child) && child.type === TableHead);
  return isValidElement<{ children?: ReactNode; sortLabel?: string }>(head) ? head.props : undefined;
}

function headColumns(grid: ReactNode[]) {
  return Children.toArray(headOf(grid)?.children);
}

function headSortLabel(grid: ReactNode[]) {
  return headOf(grid)?.sortLabel ?? "";
}

function leadColumn(grid: ReactNode[]): LeadColumn | undefined {
  const first = headColumns(grid)[0];
  if (!isValidElement<{ index?: boolean }>(first)) return undefined;
  if (first.type === TableSelectColumn) return "select";
  return first.props.index === true ? "index" : undefined;
}

/* The empty cell under the lead column in a row that spans the grid. */
function LeadCell() {
  const lead = useContext(LeadColumnContext);
  const cell = useRole("cell");
  return lead ? <td role={cell} className={`di-table-${lead}`} /> : null;
}

function holdsEmpty(grid: ReactNode[]) {
  return grid.some(
    (child) =>
      isValidElement<{ children?: ReactNode }>(child) &&
      child.type === TableBody &&
      Children.toArray(child.props.children).some((row) => isValidElement(row) && row.type === TableEmpty),
  );
}

function fillColumn(grid: ReactNode[]) {
  return headColumns(grid).findIndex(
    (column) => isValidElement<{ width?: string }>(column) && column.props.width === "fill",
  );
}

function columnSet(grid: ReactNode[]) {
  return headColumns(grid)
    .map((column) =>
      isValidElement<{ width?: string; index?: boolean; pinned?: boolean }>(column)
        ? `${String(column.key)}:${column.props.width ?? "auto"}:${column.props.index === true ? "index" : ""}:${column.props.pinned === true ? "pinned" : ""}`
        : "",
    )
    .join(",");
}

function rowHeaderColumn(grid: ReactNode[]) {
  return headColumns(grid).findIndex(
    (column) => isValidElement<{ rowHeader?: boolean }>(column) && column.props.rowHeader === true,
  );
}

/*
 * The widths the head and the first rows settle on, locked until the frame
 * changes width: a column measured by content would otherwise widen and
 * narrow with the rows a virtualized register happens to render. Nothing is
 * measured while the rows are stacked, where there are no columns. Widths
 * taken before the grid was known to scroll sideways are taken again once
 * it is: a scrolling grid keeps the pinned name on one line, so a tag
 * beside the name needs the width it wrapped into before. A head whose
 * columns change (one added, taken away or resized) is measured again:
 * widths locked for the old columns would land on the wrong ones. A grid
 * in a hidden panel is measured once it shows, one that opened on nothing
 * (`TableEmpty`) once its first rows arrive. A row drawn later with a longer
 * value widens its column (`widened`), which never narrows again.
 */
function useMeasuredColumns(
  frame: { current: HTMLDivElement | null },
  enabled: boolean,
  { empty, overflowing, columns }: { empty: boolean; overflowing: boolean; columns: string },
) {
  const [measured, setMeasured] = useState<Columns & { overflowing: boolean; columns: string }>();
  const given = useRef<Given>(new WeakMap());
  const locked = measured?.overflowing === overflowing && measured.columns === columns ? measured : undefined;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- measures after every render until the head and a first row exist, then looks for a value the rows drawn cut; with none it stops
  useLayoutEffect(() => {
    const el = frame.current;
    const table = el?.querySelector("table");
    if (!enabled || empty || !el || !table || el.clientWidth === 0) return;
    const heads = table.tHead?.rows[0]?.cells;
    const row = table.tBodies[0]?.querySelector("tr:not(.di-table-spacer)");
    if (!heads || !row || getComputedStyle(table).display !== "table") return;
    // Read from the head as drawn: a component of the caller's may draw several columns.
    const fill = Array.from(heads).findIndex((head) => head.classList.contains("is-fill"));
    if (locked) {
      const cut = cutColumns(table, given.current);
      if (![...cut].some(([i, width]) => width > locked.widths[i])) return;

      setMeasured({ ...widened(locked, cut, neededWidths(table, fill), fill, overflowing), overflowing, columns });
      return;
    }
    given.current = new WeakMap();
    const settled = Array.from(heads, (th) => th.getBoundingClientRect().width);
    const whole = wholeColumns(settled, fill, overflowing);
    // Columns that widened until the grid began to scroll keep what they had come to need.
    const needs = overflowing && measured?.columns === columns ? measured.needs : whole.map(() => 0);
    setMeasured({ widths: whole.map((width, i) => Math.max(width, needs[i])), needs, overflowing, columns });
  });
  useLayoutEffect(() => {
    const el = frame.current;
    if (!enabled || !el || typeof ResizeObserver === "undefined") return;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (Math.abs(el.clientWidth - width) > 1) {
        width = el.clientWidth;
        setMeasured(undefined);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [frame, enabled]);
  return enabled && !empty ? locked?.widths : undefined;
}

function useRole(role: string) {
  return useContext(StackContext) ? role : undefined;
}

/** Under the grid: a count, a pagination control. */
export function TableFooter({ children }: { children: ReactNode }) {
  return <div className="di-table-foot">{children}</div>;
}

/**
 * The header row of a `DataTable`, holding one `TableColumn` per column.
 */
export function TableHead({
  children,
}: {
  children: ReactNode;
  /**
   * "Sort by", in the reader's language. In a `narrow="stack"` table whose rows are stacked, one button then names
   * the order and its menu holds the sortable columns; without it their heads stay above the first card.
   */
  sortLabel?: string;
}) {
  const group = useRole("rowgroup");
  const row = useRole("row");
  return (
    <thead role={group}>
      <tr role={row}>
        {byColumn(children).map(({ cell, column }) => (
          <ColumnContext.Provider key={cell.key} value={column}>
            {cell}
          </ColumnContext.Provider>
        ))}
      </tr>
    </thead>
  );
}

/**
 * `sort` is the column the register is currently ordered by. It shows an
 * arrow and sets `aria-sort`, so the order is announced and not only drawn.
 */
/**
 * A head cell. `sort` states the order the rows are in; `onSort` makes the
 * header the control that changes it. The table never sorts: the caller
 * owns the order, because it also owns which rows are loaded.
 */
export function TableColumn({
  children,
  align = "start",
  index = false,
  sort = "none",
  onSort,
  width = "auto",
  pinned = false,
}: {
  children?: ReactNode;
  align?: "start" | "end";
  /**
   * The column whose value names each row: its body cells render as `<th scope="row">`, so a screen reader says
   * the row's name with every other cell of the row. One column per table; the first one marked wins.
   */
  rowHeader?: boolean;
  /**
   * The row's name, which stays at the inline-start edge with every column before it while the grid scrolls
   * sideways. Without it the first column headed by a word stays.
   */
  pinned?: boolean;
  /**
   * `fill` hands this column whatever width the others leave — for a bar or a meter. A length in rem fixes it, so
   * a table whose rows change (one list, then another) keeps its columns in place.
   */
  width?: "auto" | "fill" | `${number}rem`;
  /** The empty head cell above the ordinal column. */
  index?: boolean;
  sort?: "none" | "ascending" | "descending";
  /** Called when the header is pressed. Present, the column offers itself as sortable. */
  onSort?: () => void;
}) {
  const role = useRole("columnheader");
  const pin = usePin(pinned);
  const sortBar = useContext(SortBarContext);
  if (index) {
    return (
      <th scope="col" role={role} className="di-table-index">
        <span className="di-sr">{children}</span>
      </th>
    );
  }
  // A sortable column that is not the sorted one still says so, quietly: a
  // header that only reveals it is a control once pressed is a guess.
  const mark = sort === "ascending" ? "↑" : sort === "descending" ? "↓" : onSort ? "↕" : null;
  const arrow = mark ? (
    <span className={cx("di-table-sort", sort === "none" && "is-idle")} aria-hidden>
      {mark}
    </span>
  ) : null;
  return (
    <th
      scope="col"
      role={role}
      className={cx(
        align === "end" && "is-end",
        sort !== "none" && "is-sorted",
        width === "fill" && "is-fill",
        pin.className,
      )}
      style={width === "auto" || width === "fill" ? pin.style : { ...pin.style, width }}
      aria-sort={sort === "none" ? undefined : sort}
      data-pinned={pinned || undefined}
    >
      {onSort ? (
        <>
          <button type="button" className="di-table-sort-btn di-hit" onClick={onSort}>
            {children}
            {arrow}
          </button>
          {/* Stacked, the bar sorts and the button is gone: the head still says its name. */}
          {sortBar ? <span className="di-table-sort-name">{children}</span> : null}
        </>
      ) : (
        <>
          {children}
          {arrow}
        </>
      )}
    </th>
  );
}

/**
 * The head of the selection column, first in a `TableHead`: one box that says
 * whether all, some or none of the table's rows are chosen, and chooses all of
 * them or none. It reaches the rows loaded, never those a filter also matches
 * further on; `ToolbarSelection` offers those. `label` says what it takes
 * ("Select every device on this page"); it is read, and shown where the rows
 * are stacked. The table takes the `selection`.
 */
export function TableSelectColumn({ label }: { label: string }) {
  const id = useId();
  const role = useRole("columnheader");
  const pin = usePin(false);
  const selection = useSelection();
  const { keys, isDisabled, onChange } = selection;
  const chosen = chosenOf(selection);
  return (
    <th scope="col" role={role} className={cx("di-table-select", pin.className)} style={pin.style} {...pressBox}>
      <Checkbox
        id={id}
        label={label}
        hideLabel
        checked={chosen === "all"}
        indeterminate={chosen === "some"}
        disabled={keys.every((key) => isDisabled?.(key))}
        onChange={(event) => onChange(withRows(selection, keys, event.target.checked))}
      />
    </th>
  );
}

/**
 * The selection box of a row, first in its `TableRow`. `rowKey` is the row's
 * key in the `selection`, `label` names the row it chooses ("Select ws-01").
 * The whole cell is its target, 44px on a touch screen, and never opens the
 * row. A row that `isDisabled` has a box that says so; `title` gives the
 * reason, on hover and to a screen reader.
 */
export function TableSelectCell({ rowKey, label, title }: { rowKey: string; label: string; title?: string }) {
  const id = useId();
  const role = useRole("cell");
  const pin = usePin(false);
  const { selected, isDisabled, press } = useSelection();
  return (
    <td role={role} className={cx("di-table-select", pin.className)} style={pin.style} {...pressBox}>
      <Checkbox
        id={id}
        label={label}
        hideLabel
        title={title}
        checked={selected.has(rowKey)}
        disabled={isDisabled?.(rowKey) ?? false}
        onChange={(event) => press(rowKey, event.target.checked, (event.nativeEvent as globalThis.MouseEvent).shiftKey)}
      />
    </td>
  );
}

function useSelection() {
  const selection = useContext(SelectionContext);
  if (!selection) throw new Error("TableSelectColumn and TableSelectCell need the table's selection");
  return selection;
}

const boxOf = (event: MouseEvent<HTMLElement>) =>
  event.currentTarget.querySelector<HTMLInputElement>("input:not(:disabled)");

/* The cell is the box's target: a near miss presses it, with the Shift it was made with. */
const pressBox = {
  onMouseDown(event: MouseEvent<HTMLElement>) {
    if (!event.shiftKey) return;
    // Shift would mark the text from the last click to here.
    event.preventDefault();
    boxOf(event)?.focus({ preventScroll: true });
  },
  onClick(event: MouseEvent<HTMLElement>) {
    if ((event.target as Element).closest("input, label")) return;
    const { shiftKey } = event;
    boxOf(event)?.dispatchEvent(new globalThis.MouseEvent("click", { bubbles: true, cancelable: true, shiftKey }));
  },
};

/**
 * The rows of a `DataTable`, each a `TableRow`.
 */
export function TableBody({ children }: { children: ReactNode }) {
  return <tbody role={useRole("rowgroup")}>{children}</tbody>;
}

/**
 * `active` marks the row an open drawer or detail pane is showing.
 *
 * `onSelect` makes the whole row the pointer target for that pane, and only
 * such a row changes its fill under the pointer. A row is
 * not a control a keyboard can reach, so the row still carries one — a
 * `TextLink plain` on its identifier — that selects it too; the row only
 * widens where a pointer can press. Up and Down move between the rows'
 * controls, so Enter opens the next row without tabbing through every cell. A click on any control inside the row, or
 * anywhere in its `TableSelectCell`, is left to that control, one in a dialog or menu of the row to that, and a drag that marks text only marks it.
 */
export function TableRow({
  children,
  active = false,
  onSelect,
  rowIndex,
  ref,
}: {
  children: ReactNode;
  active?: boolean;
  onSelect?: () => void;
  /**
   * The row's place in the whole list, from 0, when the table renders only
   * part of it. It sets `aria-rowindex` and the `data-index` a virtualizer
   * measures the row by.
   */
  rowIndex?: number;
  /** The row element, for a virtualizer that measures rendered rows. */
  ref?: Ref<HTMLTableRowElement>;
}) {
  const role = useRole("row");
  return (
    <tr
      ref={ref}
      role={role}
      data-index={rowIndex}
      aria-rowindex={rowIndex === undefined ? undefined : rowIndex + 2}
      className={cx(active && "is-active di-row-current", onSelect && "is-selectable")}
      onClick={
        onSelect
          ? (event) => {
              if (pressesRow(event)) onSelect();
            }
          : undefined
      }
    >
      {byColumn(children).map(({ cell, column }) => (
        <ColumnContext.Provider key={cell.key} value={column}>
          {cell}
        </ColumnContext.Provider>
      ))}
    </tr>
  );
}

const ownPress =
  "a, button, input, select, textarea, label, summary, dialog, [role=menu], [role=listbox], [role=dialog], .di-table-select";

/* React hands the row the clicks of a dialog opened from it too, wherever that dialog stands in the page. */
function pressesRow(event: MouseEvent<HTMLTableRowElement>) {
  const row = event.currentTarget;
  const target = event.target as Element;
  const own = target.closest(ownPress);
  if (!row.contains(target) || (own !== null && row.contains(own))) return false;
  const marked = getSelection();
  return marked === null || marked.toString() === "" || !marked.containsNode(row, true);
}

/* Larger than any column count; a browser clamps a span to the columns there are. */
const allColumns = 1000;

/**
 * Stands in for the rows a virtualized register does not render, above or
 * below the ones on screen, so the scroll height stays that of the whole
 * list. It is hidden from assistive technology; `ref` lets the caller watch
 * it, for example to load the next page as the reader nears the end.
 */
export function TableSpacer({ height, ref }: { height: number; ref?: Ref<HTMLTableRowElement> }) {
  const style = { "--di-table-spacer": `${Math.max(0, height)}px` } as CSSProperties;
  return (
    <tr ref={ref} className={cx("di-table-spacer", height <= 0 && "is-empty")} aria-hidden style={style}>
      <td colSpan={allColumns} />
    </tr>
  );
}

/**
 * Heads a run of rows that share a value: seen in the last 24 hours, the
 * last 7 days, earlier. One row across every column in the head's band
 * and label, starting on the first data column's line, past the index or
 * selection column. Group by the order the rows are in, so each group is one run;
 * a group with no rows gets no group row. The label stays at the inline
 * start while the grid scrolls sideways.
 */
export function TableGroupRow({
  label,
  rowIndex,
  ref,
}: {
  label: string;
  /** As on `TableRow`: the row's place in the whole list when only part of it is rendered. */
  rowIndex?: number;
  ref?: Ref<HTMLTableRowElement>;
}) {
  return (
    <tr
      ref={ref}
      role={useRole("row")}
      data-index={rowIndex}
      aria-rowindex={rowIndex === undefined ? undefined : rowIndex + 2}
      className="di-table-group"
    >
      <LeadCell />
      <th scope="rowgroup" role={useRole("rowheader")} colSpan={allColumns}>
        <span className="di-table-group-label">{label}</span>
      </th>
    </tr>
  );
}

/** The ordinal cell. Mono, quiet, and the row's handle in conversation. */
export function TableIndex({ children }: { children: ReactNode }) {
  return (
    <td role={useRole("cell")} className="di-table-index di-ordinal">
      {children}
    </td>
  );
}

/**
 * The body of a table with no rows: one row across every column that says
 * why it is empty (`message`) and, as `children`, the one way out — a
 * `Button variant="ghost"` that clears the filters. The head stays, so the
 * reader sees which list is empty, and the message starts on the first
 * data column's line, past the index or selection column; the footer goes, since a count
 * of nothing repeats the message. Where the list has never held anything,
 * show an `EmptyState` instead of the table. In an `InfiniteTable` it is a child
 * beside the `TableHead`, shown once no row is loaded and none is left.
 *
 * **Accessibility:** the message is a `status`, as an `EmptyState` is, so a
 * filter that empties the list is announced. The role sits on the message
 * inside the cell; the row and the cell keep the table's own roles. With an
 * empty `message` the children take the row and say it themselves.
 */
export function TableEmpty({ message, children }: { message: string; children?: ReactNode }) {
  const announced = useAnnounced();
  const cell = useRole("cell");
  return (
    <tr role={useRole("row")} className="di-table-empty">
      <LeadCell />
      <td role={cell} colSpan={allColumns}>
        <span className="di-table-empty-body">
          {message === "" ? null : (
            <span className="di-table-empty-message" role="status">
              <span aria-hidden={announced ? undefined : true}>{message}</span>
            </span>
          )}
          {children}
        </span>
      </td>
    </tr>
  );
}

/**
 * One value in a `TableRow`. `align="end"` for figures, `mono` for
 * identifiers, timestamps and measured values. `label` names the value when a
 * narrow table stacks its rows as cards, and `pinned` keeps it at the left
 * edge with its column. `colSpan` runs it across columns: `"all"` to the
 * row's end, for a separator row between runs of rows.
 */
export function TableCell({
  children,
  align = "start",
  mono = false,
  label,
  pinned = false,
  colSpan,
}: {
  children: ReactNode;
  align?: "start" | "end";
  /** Identifiers, timestamps and measured values run in the mono track. */
  mono?: boolean;
  /**
   * The column's name, said in front of the value when the row is stacked
   * as a card (`narrow="stack"` in a narrow frame). Leave it off for the
   * row's name and its actions: they head and close the card unlabelled.
   */
  label?: string;
  /** Stays at the inline-start edge while the grid scrolls sideways; its `TableColumn` pins the whole column. */
  pinned?: boolean;
  /** How many columns the cell takes, from its own; `"all"` takes every column to the row's end. */
  colSpan?: number | "all";
}) {
  const measured = useContext(MeasuredContext);
  const fill = useContext(FillColumnContext);
  const column = useContext(ColumnContext);
  const rowHeader = useContext(RowHeaderColumnContext);
  const fills = fill !== -1 && fill === column;
  const pin = usePin(pinned, colSpan === "all" ? allColumns : colSpan);
  const heads = rowHeader !== -1 && rowHeader === column;
  const Cell = heads ? "th" : "td";
  const role = useRole(heads ? "rowheader" : "cell");
  return (
    <Cell
      scope={heads ? "row" : undefined}
      role={role}
      data-label={label}
      colSpan={colSpan === "all" ? allColumns : colSpan}
      className={cx(
        align === "end" && "is-end",
        colSpan !== undefined && "is-spanning",
        mono && "di-mono",
        pin.className,
        label && "is-labelled",
        fills && "is-fill",
      )}
      style={pin.style}
      /* A value cut by a measured column shows whole in its tooltip, as it reads now. */
      onMouseEnter={measured ? revealCut : undefined}
    >
      {children}
    </Cell>
  );
}

function revealCut(event: { currentTarget: HTMLTableCellElement }) {
  const el = event.currentTarget;
  if (el.scrollWidth > el.clientWidth + 1) el.title = el.innerText.trim();
  else el.removeAttribute("title");
}

/**
 * A value with what qualifies it underneath. `secondary` is one line, or
 * several short ones that each keep their own line — a unit price, then
 * what a quantity buys, then its total — so a narrow frame stacks them
 * instead of cutting one long line. A longer line, a description, takes
 * `secondaryWidth` and a long value `primaryWidth`: they wrap at that width,
 * so they neither widen their column nor are cut. A line that holds an
 * element, such as text a person wrote in a `<span dir="auto">`, is a
 * `CellSecondary` child in place of `secondary`. A `CellBadge` stands beside
 * the value.
 */
export function CellStack({
  primary = "",
  secondary = "",
  prose = false,
  primaryWidth,
  secondaryWidth,
  children,
}: {
  primary?: string;
  secondary?: string | readonly string[];
  /** The lines underneath are prose (an email, a description), not machine values. */
  prose?: boolean;
  /** The widest the value runs before it wraps, a name without a space too; without it the value keeps its line where the column does. */
  primaryWidth?: `${number}rem`;
  /** The widest the lines underneath run before they wrap; without it they keep their line where the column does. */
  secondaryWidth?: `${number}rem`;
  /** The value as an element instead of `primary` (a `TextLink` when the row opens a record), `CellSecondary` lines, and a `CellBadge`. */
  children?: ReactNode;
}) {
  const [badge, unbadged] = takeSlot(children, CellBadge);
  const [slotted, value] = takeSlot(unbadged, CellSecondary);
  const shown = value.length > 0 ? value : primary;
  const lines = (typeof secondary === "string" ? [secondary] : secondary).filter((line) => line !== "");
  return (
    <span
      className={cx("di-cell", primaryWidth && "is-value-wrapping", secondaryWidth && "is-wrapping")}
      style={{ "--di-cell-primary-width": primaryWidth, "--di-cell-secondary-width": secondaryWidth } as CSSProperties}
    >
      <span className={cx("di-cell-primary", badge.length > 0 && "has-badge")}>
        {badge.length > 0 || primaryWidth ? <span className="di-cell-value">{shown}</span> : shown}
        {badge}
      </span>
      <ProseContext.Provider value={prose}>
        {lines.map((line, i) => (
          <CellSecondary key={i}>{line}</CellSecondary>
        ))}
        {slotted}
      </ProseContext.Provider>
    </span>
  );
}

const ProseContext = createContext(false);

/**
 * One line under the value of a `CellStack`, for a line that holds an
 * element: `<CellSecondary><span dir="auto">{note}</span></CellSecondary>`.
 */
export function CellSecondary({ children }: { children: ReactNode }) {
  return <span className={cx("di-cell-secondary", useContext(ProseContext) && "is-prose")}>{children}</span>;
}

/**
 * Beside the value of a `CellStack`: one `Badge` or `StatusPill` that
 * qualifies it ("new", "Licensed"). It shares the value's line while it fits
 * and otherwise takes the next one.
 */
export function CellBadge({ children }: { children: ReactNode }) {
  return <span className="di-cell-badge">{children}</span>;
}

/**
 * The icon in a `CellLead`: one lucide icon, hidden from assistive technology
 * by the icon itself, before the cell's text.
 */
export function CellIcon({ children }: { children: ReactNode }) {
  return <span className="di-cell-icon">{children}</span>;
}

/**
 * The leading content of a row's name cell: a `CellIcon` beside a `CellStack`,
 * kept on one baseline.
 */
export function CellLead({ children }: { children: ReactNode }) {
  return <span className="di-cell-lead">{children}</span>;
}
