import {
  defaultRangeExtractor,
  useVirtualizer,
  useWindowVirtualizer,
  type Range,
  type Virtualizer,
} from "@tanstack/react-virtual";
import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Button } from "../../actions/Button";
import { FilterBar } from "../../actions/FilterBar";
import { Toolbar } from "../../actions/Toolbar";
import { DataTable, TableBody, TableEmpty, TableFooter, TableGroupRow, TableSpacer } from "../DataTable";
import { NewEntries } from "../NewEntries";
import { Loading } from "../../feedback/Loading";
import { useHeldHead } from "./heldHead";
import "./InfiniteTable.css";

/** What a row needs to be measured and placed: spread it onto its `TableRow`. */
export type InfiniteRowPlace = { key: string; rowIndex: number; ref: (row: HTMLTableRowElement | null) => void };

/**
 * A register too long for one page, read by scrolling: an audit log, the
 * events of a source, every run of a collector.
 *
 * **When to use:** hundreds to millions of rows, loaded page by page, or
 * a live register that gains rows while it is read. **Not** for a list
 * that fits on a few pages (`DataTable` with `Pagination`), nor where
 * the reader must reach a known page by number.
 *
 * **Anatomy:** `FilterBar` and `TableHead` as children (and a `TableEmpty`
 * for a filter that matches nothing), then the
 * rendered rows between two spacers, then a footer that counts the rows
 * or says the next page is loading; `NewEntries` floats under the app
 * bar while rows are held back.
 *
 * **States:** loading more (the footer's inline `Loading`), all loaded
 * (`footerLabel` with `hasMore` false), a page that did not arrive (the
 * footer's `retryLabel` button), entries held back (`order="newest-first"`),
 * nothing matches (a `TableEmpty` child: the body under the head, without
 * the footer, once no row is loaded and none is left to load).
 *
 * **Accessibility:** `aria-rowcount` gives the whole size once every row is
 * loaded (-1, not known, until then) and each row its `aria-rowindex`, so a
 * screen reader hears where it is although only some rows exist in the page.
 * The row that holds the focus stays, however far it is scrolled away.
 *
 * A register that grows as the reader scrolls: only the rows near the
 * viewport are rendered, the next page is asked for while the end is still
 * below the fold, and a newest-first register keeps the reader's place when
 * entries arrive above — it holds them back and says how many with
 * `NewEntries`, until the reader returns to the top or presses it.
 *
 * The table holds no data. The caller says how many rows are loaded, names
 * each by `rowKey`, renders one `TableRow` per index with `renderRow`, and
 * fetches when `onLoadMore` is called. A fetch that ends (`loadingMore` back
 * to false) without a row more while `hasMore` holds is a page that did not
 * arrive: the table asks no more until the reader presses `retryLabel` or
 * `count`, `hasMore` or `memoryKey` change, so a failing server is not
 * asked again and again. Rows not rendered are held by space as
 * tall as the rendered rows measure, so the scroll height follows the
 * density and the fonts instead of a fixed guess. Its `FilterBar` and `TableHead`
 * are children, as in `DataTable`.
 *
 * **Where it scrolls:** when the register is the page (an audit log, a
 * source's events) the page scrolls, not the table, and the head stays in
 * view under the app bar (`--di-sticky-top`) and under a sticky
 * `FilterBar` above it, also while a grid wider than the page scrolls
 * sideways; with `groupOf`, the row of the group in view stays under it. When the register is one block among others (in
 * a `Panel`, beside a record, in a `Dialog`) give it `maxRows`: it then
 * scrolls in a frame about that many rows tall, its head held at the
 * frame's top and its count under it, so the page around it stays short;
 * it asks for the next page once the reader scrolls within a frame's
 * height of the last row, never for every page at once.
 */
export function InfiniteTable({
  caption,
  count,
  rowKey,
  renderRow,
  hasMore,
  loadingMore,
  onLoadMore,
  order = "sorted",
  newEntriesLabel,
  footerLabel,
  loadingLabel,
  retryLabel,
  memoryKey,
  estimateRowHeight,
  indexed = false,
  narrow = "scroll",
  layout = "measured",
  maxRows,
  groupOf,
  children,
}: {
  caption: string;
  /** Rows loaded so far. */
  count: number;
  /** A stable key for the row at this index. */
  rowKey: (index: number) => string;
  /** One `TableRow` for the row at this index, with `place` spread onto it. */
  renderRow: (index: number, place: InfiniteRowPlace) => ReactNode;
  /** More rows exist beyond those loaded. */
  hasMore: boolean;
  /** A page is being fetched. */
  loadingMore: boolean;
  onLoadMore: () => void;
  /** `newest-first` holds back rows that arrive above while the reader is further down. */
  order?: "newest-first" | "sorted";
  /** "3 new entries", for the held rows. */
  newEntriesLabel: (held: number) => string;
  /** The footer line for the rows shown, e.g. "120 loaded" or "All 132 entries". */
  footerLabel: (shown: number, hasMore: boolean) => string;
  /** Said while the next page loads. */
  loadingLabel: string;
  /** The footer's button after a page did not arrive, e.g. "Try again"; it asks for the page once more. */
  retryLabel: string;
  /**
   * Names the register and its query, so its measured rows are kept when it is shown again (back from a detail page),
   * and so a new query is a new list: nothing in it is held back as new, and a page the old one waited for is forgotten.
   */
  memoryKey?: string;
  /** The height of a row not yet rendered, until the first rows are measured; after that, their mean. */
  estimateRowHeight?: number;
  indexed?: boolean;
  narrow?: "scroll" | "stack";
  /** Column widths are measured once and kept while rows come and go; `auto` lets each render size them. */
  layout?: "auto" | "measured";
  /**
   * Scrolls in a frame about this many rows tall instead of with the page; the next page is asked for once no more
   * than this many rows are left below the view. Leave it out when the register is the page.
   */
  maxRows?: number;
  /**
   * The label of the group the row at this index belongs to. A `TableGroupRow` heads each run of rows with one
   * label, so the rows come in the order they are grouped by, and a group with no rows loaded has no row.
   */
  groupOf?: (index: number) => string;
  /**
   * `FilterBar` (or the selection bar, a `Toolbar`), `TableHead` and an optional `TableEmpty`: the body when no row is loaded and none is left to load,
   * which says why, with its one way out; the footer goes with it.
   */
  children: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLTableRowElement>(null);
  const framed = maxRows !== undefined;
  const frame = useFrame(host, framed);
  const start = useListStart(top, frame);
  const keys = useMemo(() => Array.from({ length: count }, (_, i) => rowKey(i)), [count, rowKey]);
  const held = useHeld(keys, order === "newest-first", host, frame, memoryKey);
  const shown = count - held.count;
  const entries = useMemo(() => entriesOf(held.count, count, keys, groupOf), [held.count, count, keys, groupOf]);
  const [focused, setFocused] = useState<string>();
  const focusedAt = useMemo(
    () => (focused === undefined ? -1 : entries.findIndex((entry) => entry.key === focused)),
    [entries, focused],
  );

  const [remembered] = useState(() => (memoryKey === undefined ? undefined : measured.get(memoryKey)));
  const [seed] = useState(() => Array.from(remembered ?? [], ([key, size]) => ({ ...unplaced, key, size, end: size })));
  const sized = useRef(remembered);
  const mean = useRef<Mean>({ of: 0, size: 0 });
  const common = {
    count: entries.length,
    estimateSize: () => meanSize(sized.current, mean.current) ?? estimateRowHeight ?? fallbackRowHeight,
    overscan: 12,
    scrollMargin: start,
    getItemKey: useCallback((index: number) => entries[index].key, [entries]),
    rangeExtractor: (range: Range) => drawnIndexes(range, entries, groupOf !== undefined, focusedAt),
    initialMeasurementsCache: seed,
  };
  // Both hooks run every render, as hooks must; the one that does not fit the register stays disabled.
  const onPage = useWindowVirtualizer<HTMLTableRowElement>({ ...common, enabled: !framed });
  // eslint-disable-next-line react-hooks/incompatible-library -- the component reads the virtualizer afresh each render and memoizes nothing from it
  const inFrame = useVirtualizer<HTMLElement, HTMLTableRowElement>({
    ...common,
    enabled: framed && frame !== null,
    getScrollElement: () => frame,
  });
  const virtualizer = framed ? inFrame : onPage;
  useLayoutEffect(() => {
    sized.current = virtualizer.itemSizeCache;
  }, [virtualizer]);
  // Still the old list's while the cleanup below runs for a changed `memoryKey`.
  const placed = useRef(entries);
  useEffect(
    () => () => {
      if (memoryKey) remember(memoryKey, virtualizer.itemSizeCache, placed.current);
    },
    [memoryKey, virtualizer],
  );
  useEffect(() => {
    placed.current = entries;
  }, [entries]);
  const items = virtualizer.getVirtualItems();
  const nearInFrame =
    maxRows !== undefined && frame !== null && rowsPastView(virtualizer.range, entries.length) <= maxRows;
  const end = useNearEnd({ hasMore, loadingMore, keys, onLoadMore, framed, nearInFrame, memoryKey });
  // The button leaves with the page it asked for: its focus goes on to the table instead of falling to the page's top.
  const handOn = useCallback((button: HTMLButtonElement | null) => {
    if (!button) return;
    return () => {
      if (button === document.activeElement) focusTable(host.current);
    };
  }, []);
  useHeldHead(host, !framed);

  const toolbar: ReactNode[] = [];
  const head: ReactNode[] = [];
  const empty: ReactNode[] = [];
  // Keyed by their place (toArray), so the rows stay as they are when the toolbar comes or goes.
  Children.toArray(children).forEach((child) => {
    if (isValidElement(child) && (child.type === FilterBar || child.type === Toolbar)) toolbar.push(child);
    else if (isValidElement(child) && child.type === TableEmpty) empty.push(child);
    else head.push(child);
  });
  const last = items.at(-1);
  const after = last ? virtualizer.getTotalSize() - (last.end - start) : 0;
  const nothing = empty.length > 0 && count === 0 && !hasMore && !loadingMore;

  return (
    <div
      ref={host}
      className={framed ? "di-infinite is-framed" : "di-infinite"}
      onFocus={(event) => setFocused(rowKeyOf(event.target, entries))}
      onBlur={(event) => {
        // The window losing the focus is no reason to let the row go: it gets the focus back with the window.
        if (document.activeElement !== event.target) setFocused(undefined);
      }}
    >
      {order === "newest-first" ? (
        <NewEntries label={held.count > 0 ? newEntriesLabel(held.count) : ""} onShow={held.show} />
      ) : null}
      <DataTable
        caption={caption}
        rowCount={hasMore ? -1 : entries.length}
        indexed={indexed}
        narrow={narrow}
        layout={layout}
        maxRows={maxRows}
      >
        {toolbar}
        {head}
        <TableBody>
          {nothing ? empty : null}
          <TableSpacer ref={top} height={items.length === 0 ? 0 : items[0].start - start} />
          {items.flatMap((r, at) => {
            const entry = entries[r.index];
            const place = { key: String(r.key), rowIndex: r.index, ref: virtualizer.measureElement };
            const row =
              entry.group === undefined ? (
                renderRow(entry.row, place)
              ) : (
                <TableGroupRow key={place.key} label={entry.group} rowIndex={place.rowIndex} ref={place.ref} />
              );
            // The open group's row and the focused one are drawn at their place, however far from the rows in view.
            const apart = at > 0 && r.index > items[at - 1].index + 1;
            return apart ? [<TableSpacer key={`before:${r.key}`} height={r.start - items[at - 1].end} />, row] : [row];
          })}
          <TableSpacer height={after} />
        </TableBody>
        {nothing ? null : (
          <TableFooter>
            <span ref={end.target}>
              {loadingMore ? <Loading shape="inline" label={loadingLabel} delay={0} /> : footerLabel(shown, hasMore)}
            </span>
            {end.stalled ? (
              <Button ref={handOn} variant="secondary" size="sm" loading={loadingMore} onClick={end.retry}>
                {retryLabel}
              </Button>
            ) : null}
          </TableFooter>
        )}
      </DataTable>
    </div>
  );
}

/* Rows not yet rendered are as tall as the rendered ones: density, fonts and wrapping set the real height, not a constant. */
const fallbackRowHeight = 44;
type Mean = { of: number; size: number };
function meanSize(sizes: Map<unknown, number> | undefined, mean: Mean) {
  if (!sizes || sizes.size === 0) return undefined;
  if (mean.of !== sizes.size) {
    let sum = 0;
    for (const size of sizes.values()) sum += size;
    mean.of = sizes.size;
    mean.size = sum / sizes.size;
  }
  return mean.size;
}

/*
 * What the virtualizer places: the rows shown, each run of one group headed by its group row. A group row is
 * keyed by its label and how often that label has started a run, so it keeps its key while rows arrive above.
 */
type Entry = { key: string; row: number; group?: string };
function entriesOf(
  from: number,
  count: number,
  keys: string[],
  groupOf: ((index: number) => string) | undefined,
): Entry[] {
  const entries: Entry[] = [];
  const runs = new Map<string, number>();
  let last: string | undefined;
  for (let row = from; row < count; row++) {
    const group = groupOf?.(row);
    if (group !== undefined && group !== last) {
      const run = runs.get(group) ?? 0;
      runs.set(group, run + 1);
      entries.push({ key: `group:${run}:${group}`, row, group });
    }
    last = group;
    entries.push({ key: keys[row], row });
  }
  return entries;
}

/*
 * The rows drawn: those in and near the view; the group row of the group the view starts in, so it can stay under the
 * head while the reader is in its group; and the row that holds the focus with its neighbours, so a scroll does not
 * drop the focus and the arrow keys go on from it.
 */
function drawnIndexes(range: Range, entries: Entry[], grouped: boolean, focused: number) {
  const indexes = new Set(defaultRangeExtractor(range));
  if (grouped) {
    let open = Math.min(range.startIndex, entries.length - 1);
    while (open >= 0 && entries[open].group === undefined) open--;
    if (open >= 0) indexes.add(open);
  }
  // Two either way: the next entry can be a group row, which takes no focus.
  if (focused >= 0) for (let at = focused - 2; at <= focused + 2; at++) if (entries[at]) indexes.add(at);
  return [...indexes].sort((a, b) => a - b);
}

/* The key of the entry whose row holds the element. */
function rowKeyOf(el: Element, entries: Entry[]) {
  const index = el.closest<HTMLElement>("tr[data-index]")?.dataset.index;
  return index === undefined ? undefined : entries[Number(index)]?.key;
}

/* The table's scroll region, for a focus whose control has gone. */
function focusTable(host: HTMLElement | null) {
  const region = host?.querySelector<HTMLElement>(".di-table-scroll");
  if (!region) return;
  if (!region.hasAttribute("tabindex")) region.tabIndex = -1;
  region.focus({ preventScroll: true });
}

/* Measured heights per register, by row: shown again, it has its real height at once, so a restored scroll position fits. */
type Sizes = Virtualizer<Element, Element>["itemSizeCache"];
const measured = new Map<string, Sizes>();
function remember(key: string, sizes: Sizes, entries: Entry[]) {
  const own = new Set<unknown>(entries.map((entry) => entry.key));
  measured.delete(key);
  measured.set(key, new Map([...sizes].filter(([row]) => own.has(row))));
  if (measured.size > 20) measured.delete(measured.keys().next().value as string);
}
/* The virtualizer takes remembered heights as placed items and reads only their key and size. */
const unplaced = { index: 0, start: 0, lane: 0 };

/* The frame a framed register scrolls in: the table's own scroll region. */
function useFrame(host: RefObject<HTMLElement | null>, framed: boolean) {
  const [frame, setFrame] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const el = framed ? (host.current?.querySelector<HTMLElement>(".di-table-scroll") ?? null) : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the frame exists only once the table is laid out
    setFrame(el);
  }, [host, framed]);
  return frame;
}

/*
 * Where the first row starts in what scrolls: the document, or the frame
 * (under the head held at its top). Content above the register can move it.
 */
function useListStart(top: RefObject<Element | null>, frame: HTMLElement | null) {
  const [start, setStart] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- content above the register can move it on any render; an unchanged start does not render again
  useLayoutEffect(() => {
    const el = top.current;
    if (!el) return;
    const at = Math.round(
      frame
        ? el.getBoundingClientRect().top - frame.getBoundingClientRect().top + frame.scrollTop
        : el.getBoundingClientRect().top + window.scrollY,
    );
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the start is read from layout before paint
    if (Math.abs(at - start) > 1) setStart(at);
  });
  return start;
}

/* On the page, the next page is asked for while the end of the loaded rows is this far below the viewport. */
const ahead = "0px 0px 800px 0px";

/*
 * In a frame the footer stays in view under it and the spacer after the rendered rows is always just past them, so
 * neither says how far the reader is from the end. The rows past the last one in view do: within one frame's rows of
 * the end, the next page is asked for. Before the frame is measured nothing is in view and nothing is asked; with no
 * row loaded the end is in view.
 */
function rowsPastView(range: { endIndex: number } | null, entries: number) {
  if (entries === 0) return 0;
  return range ? entries - 1 - range.endIndex : Infinity;
}

function useNearEnd({
  hasMore,
  loadingMore,
  keys,
  onLoadMore,
  framed,
  nearInFrame,
  memoryKey,
}: {
  hasMore: boolean;
  loadingMore: boolean;
  keys: string[];
  onLoadMore: () => void;
  framed: boolean;
  /** A framed register's view is near its end (`rowsPastView`); on the page the footer is watched instead. */
  nearInFrame: boolean;
  memoryKey: string | undefined;
}) {
  const [target, setTarget] = useState<Element | null>(null);
  const [onPage, setNear] = useState(false);
  const near = framed ? nearInFrame : onPage;
  const load = useRef(onLoadMore);
  useInsertionEffect(() => {
    load.current = onLoadMore;
  });
  useEffect(() => {
    if (!target || framed) return;
    const observer = new IntersectionObserver((seen) => setNear(seen.at(-1)?.isIntersecting ?? false), {
      rootMargin: ahead,
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [target, framed]);
  const loaded = keys.length;
  /* The register as it was when a page was asked for, and when one did not arrive: a stall holds while nothing changed. */
  const asked = useRef<Asked | null>(null);
  const [stall, setStall] = useState<Stall | null>(null);
  const stalled =
    stall !== null && stall.loaded === loaded && stall.hasMore === hasMore && stall.memoryKey === memoryKey;
  // An observer reports changes only; a short page can leave the end in reach, so each page checks again.
  useEffect(() => {
    if (loadingMore) return;
    if (asked.current !== null) {
      // Another query, or rows that do not hold the old first one, is another list: the page was not for it.
      const { loaded: had, first, memoryKey: list } = asked.current;
      const same = list === memoryKey && (first === undefined || keys.includes(first));
      asked.current = null;
      if (same && loaded <= had && hasMore) {
        setStall({ loaded, hasMore, memoryKey });
        return;
      }
    }
    if (near && hasMore && !stalled) {
      asked.current = { loaded, first: keys[0], memoryKey };
      load.current();
    }
    // The keys are a new array with every render of the caller; what they change here is their number and the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a page is judged when the load ends or the list changes, not at each render
  }, [near, hasMore, loadingMore, loaded, stalled, memoryKey]);
  const retry = () => {
    // The stall holds until a page arrives, so the button stays where the reader pressed it.
    asked.current = { loaded, first: keys[0], memoryKey };
    load.current();
  };
  return { target: setTarget, stalled, retry };
}

type Asked = { loaded: number; first: string | undefined; memoryKey: string | undefined };
type Stall = { loaded: number; hasMore: boolean; memoryKey: string | undefined };

/* The line under the app bar and a sticky toolbar: the register's scroll margin, resolved to pixels (InfiniteTable.css). */
function heldLine(host: HTMLElement) {
  return parseFloat(getComputedStyle(host).scrollMarginTop) || 0;
}

/** How many of `keys` arrived above the row the reader's view is anchored to. */
export function heldCount(keys: string[], anchor: string | undefined) {
  if (anchor === undefined) return 0;
  const at = keys.indexOf(anchor);
  return at < 0 ? 0 : at;
}

/*
 * Entries that arrive above while the reader is further down are held back: the view is anchored to the row that was
 * first when the reader left the top. A changed list is a new list: once its rows are there, its own first row is the
 * anchor, and so it is when the anchor's row is gone.
 */
function useHeld(
  keys: string[],
  enabled: boolean,
  host: RefObject<HTMLElement | null>,
  frame: HTMLElement | null,
  memoryKey: string | undefined,
) {
  const [anchor, setAnchor] = useState<string>();
  const [atTop, setAtTop] = useState(true);
  const first = keys[0];
  useEffect(() => {
    if (!enabled) return;
    const check = () => {
      if (frame) return setAtTop(frame.scrollTop <= 0);
      const el = host.current;
      const table = el?.querySelector("table");
      // Past the line the head is held, and the first row passes under it.
      setAtTop(!el || !table || table.getBoundingClientRect().top >= heldLine(el) - 1);
    };
    check();
    const scroller = frame ?? window;
    scroller.addEventListener("scroll", check, { passive: true });
    return () => scroller.removeEventListener("scroll", check);
  }, [enabled, host, frame]);
  /* `changing`: another list was named, and the rows are still the old one's. */
  const [seen, setSeen] = useState({ atTop, first, memoryKey, changing: false });
  if (seen.atTop !== atTop || seen.first !== first || seen.memoryKey !== memoryKey) {
    const changed = seen.changing || seen.memoryKey !== memoryKey;
    const arrived = seen.first !== first;
    setSeen({ atTop, first, memoryKey, changing: changed && !arrived });
    setAnchor((a) => {
      if (atTop) return undefined;
      return a === undefined || (changed && arrived) || !keys.includes(a) ? first : a;
    });
  }
  const show = useCallback(() => {
    setAnchor(undefined);
    const el = host.current;
    if (!el) return;
    focusTable(el);
    if (frame) frame.scrollTo({ top: 0, behavior: "smooth" });
    else {
      const top = el.getBoundingClientRect().top + window.scrollY - heldLine(el);
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }, [host, frame]);
  return { count: enabled ? heldCount(keys, anchor) : 0, show };
}
