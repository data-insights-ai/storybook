import { useLayoutEffect, useState } from "react";

export type FrameState = {
  /** The grid is wider than its frame and scrolls sideways. */
  overflowing: boolean;
  /** Columns are hidden past the inline start (scrolled), or past the inline end. */
  moreStart: boolean;
  moreEnd: boolean;
  /** The last column that stays at the inline start, -1 for none. */
  through: number;
  /** Where each pinned column sticks, from the inline start, measured once the grid scrolls. */
  offsets?: number[];
  /** Where the pinned columns end, from the inline start: the edge the start shade falls from. */
  pinEnd: number;
};

const AT_REST: FrameState = { overflowing: false, moreStart: false, moreEnd: false, through: -1, pinEnd: 0 };

const same = (a: FrameState, b: FrameState) =>
  a.overflowing === b.overflowing &&
  a.moreStart === b.moreStart &&
  a.moreEnd === b.moreEnd &&
  a.through === b.through &&
  a.pinEnd === b.pinEnd &&
  (a.offsets ?? []).join() === (b.offsets ?? []).join();

/* What a frame has to grow by before a scrolling grid is asked whether it fits again (`useFrame`). */
const ROOM = 24;

/*
 * Whether the grid is wider than its frame, which side hides columns, and
 * where the pinned columns stick. A frame that keeps its head in view clips
 * instead of scrolling; once the columns no longer fit, it hands the sticky
 * head back for a sideways scroll, so no column is cut off.
 *
 * The row's name is read from the head as drawn, so a head a caller's own
 * component renders counts too: the column marked `pinned`, or in a grid
 * that scrolls the first one headed by words (not the ordinal, not a
 * selection box). A stacked table pins only what is marked, since its name
 * heads the card. Every column before the name stays with it. The pinned columns
 * stick one after the other, each at the summed width of those before it, so a
 * selection column and the row's name both stay. `scrollLeft` runs negative in
 * a right-to-left frame, so the side is read from its distance to the start.
 *
 * A grid that scrolls keeps its values on one line, so a frame that grew is
 * asked again with the values free to wrap. Growing by a scrollbar's width
 * does not count: wrapping can bring that scrollbar back, and the two would
 * take turns. `columns` names the head's columns, measured again when they change.
 */
export function useFrame(frame: { current: HTMLDivElement | null }, stack: boolean, columns: string): FrameState {
  const [state, setState] = useState<FrameState>(AT_REST);
  useLayoutEffect(() => {
    const el = frame.current;
    const table = el?.querySelector("table");
    if (!el || !table || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const max = el.scrollWidth - el.clientWidth;
      // Stacked rows have no columns to scroll to; calling them overflowing would keep their cells on one line, and so overflowing.
      const stacked = stack && getComputedStyle(table).display !== "table";
      // Whole pixels can differ by one from rounding alone; whether that one is real, the unrounded widths say.
      const over = table.getBoundingClientRect().width - el.getBoundingClientRect().width;
      const overflowing = !stacked && (over > 0.5 || table.scrollWidth > el.clientWidth + 1);
      const at = Math.abs(el.scrollLeft);
      const head = Array.from(table.tHead?.rows[0]?.cells ?? []);
      const through = nameColumn(head, stack);
      let offsets: number[] | undefined;
      if (overflowing && through > 0) {
        offsets = [0];
        for (let i = 1; i <= through; i++) {
          offsets.push(offsets[i - 1] + head[i - 1].getBoundingClientRect().width);
        }
      }
      const pinEnd = overflowing ? edgeAfter(head, through) : 0;
      const next = {
        overflowing,
        moreStart: overflowing && at > 1,
        moreEnd: overflowing && at < max - 1,
        through,
        offsets,
        pinEnd,
      };
      setState((prev) => (same(prev, next) ? prev : next));
    };
    const settled = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (state.overflowing && el.clientWidth > settled + ROOM) setState((prev) => ({ ...prev, overflowing: false }));
      else measure();
    });
    observer.observe(el);
    observer.observe(table);
    el.addEventListener("scroll", measure, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
    // The pinned column's least width and the one-line rule of a scrolling grid change what was just measured, so it is
    // measured again before the paint rather than a frame later.
  }, [frame, stack, columns, state.through, state.overflowing]);
  return state;
}

function edgeAfter(head: HTMLTableCellElement[], through: number) {
  return head.slice(0, through + 1).reduce((end, cell) => end + cell.getBoundingClientRect().width, 0);
}

function nameColumn(head: HTMLTableCellElement[], stack: boolean) {
  const marked = head.findLastIndex((cell) => cell.hasAttribute("data-pinned"));
  if (marked !== -1 || stack) return marked;
  return head.findIndex(
    (cell) =>
      !cell.classList.contains("di-table-index") &&
      (cell.textContent ?? "").trim() !== "" &&
      cell.querySelector("input, select, textarea") === null,
  );
}
