import { Children, isValidElement, useEffect, useRef, type ReactNode } from "react";
import { FilterBar } from "../../actions/FilterBar";
import { Toolbar } from "../../actions/Toolbar";
import { Loading } from "../../feedback/Loading";
import { Panel } from "../../layout/page/Panel";
import { TableEmpty, type TableSelection } from "../DataTable";
import { InfiniteTable, whenOver, type InfiniteRowPlace, type LoadPage } from "../InfiniteTable";

/** What a list read page by page from a server cursor tells the table. */
export type CursorTableList<T> = {
  items: readonly T[];
  isPending: boolean;
  isError?: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  /** Hand on the promise of the fetch, so the table knows when it is over, also one a live update cancelled. */
  fetchNextPage: LoadPage;
};

export type CursorTableLabels = {
  loading: string;
  loadingMore: string;
  retry: string;
  /** How many entries arrived above while the reader was further down. */
  newEntries: (count: number) => string;
  /** The footer: entries loaded so far, or all of them once nothing is left. */
  footer: (count: number, hasMore: boolean) => string;
};

/** Shown on a surface instead of the table when the list never held a row: an `EmptyState`. */
export function CursorTableEmpty({ children }: { children: ReactNode }) {
  return children;
}

/** Shown instead of the table when the list could not be read: a `LoadError`. */
export function CursorTableFailed({ children }: { children: ReactNode }) {
  return children;
}

/**
 * An `InfiniteTable` fed by a cursor list, with the states around it: a
 * skeleton while the first page loads, `CursorTableFailed` in place of a
 * list that could not be read (never the empty state), `CursorTableEmpty` on a
 * surface when the list never held a row. A page without a row while more
 * follow is read past, until a row, the end or an error arrives. While a
 * filter or a search is set, pass a `TableEmpty` child: a list it empties
 * keeps the table and its head, with that line in its body. A `FilterBar`
 * stays through all of it: the skeleton and the failure then stand in the
 * table's body, so a search keeps its words and the focus while it loads.
 *
 * **Anatomy:** children as `InfiniteTable` takes them (`FilterBar`,
 * `TableHead`, a `TableEmpty`), plus `CursorTableEmpty` and
 * `CursorTableFailed`.
 */
export function CursorTable<T>({
  caption,
  list,
  rowKey,
  row,
  groupOf,
  isEntry,
  onSurface = false,
  labels,
  order = "sorted",
  memoryKey,
  indexed,
  narrow,
  estimateRowHeight,
  maxRows,
  selection,
  children,
}: {
  caption: string;
  list: CursorTableList<T>;
  rowKey: (item: T) => string;
  /** One `TableRow` per item, with the place spread onto it. */
  row: (item: T, place: InfiniteRowPlace) => ReactNode;
  /** The label of the item's group; a group row heads each run, so it follows the list's order. */
  groupOf?: (item: T) => string;
  /** Which rows are entries when some are not (separators); only those are counted. */
  isEntry?: (item: T) => boolean;
  /** Already on a surface (a detail section), so the empty state needs no panel of its own. */
  onSurface?: boolean;
  labels: CursorTableLabels;
  /** Newest-first lists hold back entries that arrive above while the reader is further down. */
  order?: "newest-first" | "sorted";
  /** Identifies the list and its query, for restoring its measured rows after back. */
  memoryKey?: string;
  indexed?: boolean;
  narrow?: "scroll" | "stack";
  estimateRowHeight?: number;
  maxRows?: number;
  /** The rows chosen for an action, as in `InfiniteTable`; a row that is not an entry is passed over. */
  selection?: TableSelection;
  children: ReactNode;
}) {
  const { items } = list;
  const parts = Children.toArray(children);
  const slot = (type: unknown) => parts.find((child) => isValidElement(child) && child.type === type);
  const empty = slot(CursorTableEmpty);
  const failed = slot(CursorTableFailed);
  const table = parts.filter((child) => child !== empty && child !== failed);
  const entries = (rows: readonly T[]) => (isEntry ? rows.filter(isEntry).length : rows.length);
  const failing = list.isError === true && items.length === 0;
  const blank = !failing && !list.isPending && items.length === 0 && list.hasNextPage;
  useNextPage(blank && !list.isFetchingNextPage, list.fetchNextPage);
  const waiting = !failing && (list.isPending || blank);
  const filtered = Boolean(slot(FilterBar) ?? slot(Toolbar));
  if (failing && !filtered) return failed ?? null;
  if (waiting && !filtered) return <Loading shape="table" label={labels.loading} rows={6} />;
  if (!failing && !waiting && items.length === 0 && !slot(TableEmpty)) {
    return onSurface ? (empty ?? null) : empty ? <Panel>{empty}</Panel> : null;
  }
  const standIn = failing ? failed : waiting ? <Loading shape="rows" label={labels.loading} rows={6} /> : undefined;
  const reading = !failing && !waiting;
  return (
    <InfiniteTable
      caption={caption}
      count={reading ? items.length : 0}
      rowKey={(i) => rowKey(items[i])}
      groupOf={groupOf && ((i) => groupOf(items[i]))}
      renderRow={(i, place) => row(items[i], place)}
      hasMore={reading && list.hasNextPage}
      loadingMore={reading && list.isFetchingNextPage}
      onLoadMore={list.fetchNextPage}
      order={order}
      memoryKey={memoryKey}
      indexed={indexed}
      narrow={narrow}
      estimateRowHeight={estimateRowHeight}
      maxRows={maxRows}
      selection={
        selection && withoutSeparators(selection, isEntry ? items.filter((item) => !isEntry(item)) : [], rowKey)
      }
      newEntriesLabel={(held) => labels.newEntries(entries(items.slice(0, held)))}
      footerLabel={(shown, more) => labels.footer(entries(items.slice(items.length - shown)), more)}
      loadingLabel={labels.loadingMore}
      retryLabel={labels.retry}
    >
      {reading ? table : table.filter((child) => child !== slot(TableEmpty))}
      {reading ? null : <TableEmpty message="">{standIn}</TableEmpty>}
    </InfiniteTable>
  );
}

/* The head's box and a range leave out a row that is not an entry. */
function withoutSeparators<T>(selection: TableSelection, separators: T[], rowKey: (item: T) => string): TableSelection {
  if (separators.length === 0) return selection;
  const apart = new Set(separators.map(rowKey));
  return { ...selection, isDisabled: (key) => apart.has(key) || (selection.isDisabled?.(key) ?? false) };
}

/*
 * Asks for the page each time `wanted` turns true, and once more when it is over and still wanted: a live update may
 * have cancelled it. A list that answers with an error, or not at all, is not asked again.
 */
function useNextPage(wanted: boolean, fetchNextPage: LoadPage) {
  const fetch = useRef(fetchNextPage);
  useEffect(() => {
    fetch.current = fetchNextPage;
  });
  useEffect(() => {
    if (!wanted) return;
    return whenOver(fetch.current(), () => void fetch.current());
  }, [wanted]);
}
