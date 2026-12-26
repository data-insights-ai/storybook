import { useEffect, useRef, type RefObject } from "react";
import { rangeOf, withRows, type RowSelection } from "./selection";

/** What the boxes of a table read and press. */
export type Selecting = RowSelection & { press: (key: string, chosen: boolean, range: boolean) => void };

/** The table's selection with the row pressed last, where a range starts. */
export function useSelecting(
  frame: RefObject<HTMLElement | null>,
  selection: RowSelection | undefined,
): Selecting | undefined {
  const last = useRef<string>(undefined);
  useFocusAfterClear(frame, selection !== undefined && selection.selected.size > 0);
  if (!selection) return undefined;
  const press = (key: string, chosen: boolean, range: boolean) => {
    const rows = range ? rangeOf(selection, last.current, key) : [key];
    last.current = key;
    selection.onChange(withRows(selection, rows, chosen));
  };
  return { ...selection, press };
}

/*
 * Clearing the selection takes the selection bar away, and with it the button
 * that was pressed. The focus that went with it goes on to the head's box
 * instead of falling to the page's top; a focus that is elsewhere stays.
 */
function useFocusAfterClear(frame: RefObject<HTMLElement | null>, choosing: boolean) {
  const last = useRef<Element>(undefined);
  useEffect(() => {
    if (!choosing) {
      const left = last.current;
      last.current = undefined;
      if (!left || left.isConnected || document.activeElement !== document.body) return;
      frame.current?.querySelector<HTMLElement>("thead .di-table-select input")?.focus({ preventScroll: true });
      return;
    }
    const note = (event: FocusEvent) => {
      last.current = event.target as Element;
    };
    document.addEventListener("focusin", note);
    return () => document.removeEventListener("focusin", note);
  }, [frame, choosing]);
}
