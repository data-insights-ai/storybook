import { Children, isValidElement, type ReactElement, type ReactNode } from "react";

/**
 * The cells of a row, each with the column it starts in, as the browser lays
 * them out: a cell left out by a condition takes no column, a cell across
 * columns takes as many as it spans.
 */
export function byColumn(cells: ReactNode): { cell: ReactElement; column: number }[] {
  let next = 0;
  return Children.toArray(cells).flatMap((cell) => {
    if (!isValidElement<{ colSpan?: number | "all" }>(cell)) return [];
    const column = next;
    next += typeof cell.props.colSpan === "number" ? cell.props.colSpan : 1;
    return [{ cell, column }];
  });
}
