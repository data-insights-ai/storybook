/** The cells of the rows drawn that stand in one column each: a cell across columns says nothing about any one of them. */
function cellsByColumn(table: HTMLTableElement): HTMLTableCellElement[][] {
  const rows = Array.from(table.tBodies).flatMap((body) => Array.from(body.rows));
  return rows
    .map((row) => Array.from(row.cells))
    .filter((cells) => cells.length > 0 && cells.every((cell) => cell.colSpan === 1));
}

/** The values that were given the width they asked for, by cell: one still cut then grows with its column, and gets no more. */
export type Given = WeakMap<HTMLTableCellElement, string>;

/** The columns that cut a value in the rows drawn, each with the width that value needs. */
export function cutColumns(table: HTMLTableElement, given: Given): Map<number, number> {
  const cut = new Map<number, number>();
  for (const cells of cellsByColumn(table))
    cells.forEach((cell, i) => {
      const over = cell.scrollWidth - cell.clientWidth;
      if (over < 1 || getComputedStyle(cell).overflowX !== "hidden" || given.get(cell) === cell.textContent) return;
      given.set(cell, cell.textContent);
      cut.set(i, Math.max(cut.get(i) ?? 0, Math.ceil(cell.getBoundingClientRect().width + over)));
    });
  return cut;
}

/** The width each column needs for its head and the rows drawn; a filling column, whose prose wraps, needs its smallest one. */
export function neededWidths(table: HTMLTableElement, fill: number): number[] {
  const heads = Array.from(table.tHead?.rows[0]?.cells ?? []);
  const needs = heads.map((head) => Math.max(contentWidth(head), parseFloat(getComputedStyle(head).minWidth) || 0));
  for (const cells of cellsByColumn(table))
    cells.forEach((cell, i) => {
      if (i !== fill && i < needs.length) needs[i] = Math.max(needs[i], contentWidth(cell));
    });
  return needs.map(Math.ceil);
}

function contentWidth(cell: HTMLTableCellElement) {
  const range = document.createRange();
  range.selectNodeContents(cell);
  const style = getComputedStyle(cell);
  const frame = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"] as const;
  return frame.reduce((sum, side) => sum + (parseFloat(style[side]) || 0), range.getBoundingClientRect().width);
}
