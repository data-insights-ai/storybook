/** Which rows are chosen, by key; the caller owns the set, because it also owns what is done with it. */
export type TableSelection = {
  selected: ReadonlySet<string>;
  /** The set after a press on a box: one row, a range, or every row. Chosen rows the table does not hold stay in it. */
  onChange: (selected: Set<string>) => void;
  /** A row that cannot be chosen: its box is disabled, and a range or the head's box passes it over. */
  isDisabled?: (key: string) => boolean;
};

/** A selection with the rows it is made in, in the order they are read. */
export type RowSelection = TableSelection & { keys: readonly string[] };

export function chosenOf({ keys, selected, isDisabled }: RowSelection): "all" | "some" | "none" {
  let chosen = false;
  let open = false;
  for (const key of keys) {
    if (selected.has(key)) chosen = true;
    else if (!isDisabled?.(key)) open = true;
    if (chosen && open) return "some";
  }
  return chosen ? "all" : "none";
}

export function withRows({ selected, isDisabled }: TableSelection, keys: readonly string[], chosen: boolean) {
  const next = new Set(selected);
  for (const key of keys) {
    if (isDisabled?.(key)) continue;
    if (chosen) next.add(key);
    else next.delete(key);
  }
  return next;
}

/**
 * The rows from the one pressed last to this one, whichever comes first. A
 * cleared selection starts over, and so does a list that no longer holds the
 * row pressed last: then it is this row alone.
 */
export function rangeOf({ keys, selected }: RowSelection, from: string | undefined, to: string) {
  const start = from === undefined || selected.size === 0 ? -1 : keys.indexOf(from);
  const end = keys.indexOf(to);
  if (start === -1 || end === -1) return [to];
  return keys.slice(Math.min(start, end), Math.max(start, end) + 1);
}
