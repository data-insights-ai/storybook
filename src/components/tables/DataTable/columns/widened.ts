/** Locked column widths, and the most each column has been seen to need. */
export type Columns = { widths: number[]; needs: number[] };

/**
 * The locked widths once a value turned up that its column cuts (`cut`, the
 * width each cut column needs). While the grid fits its frame the room comes
 * from the columns that can spare it, the filling one first and then the one
 * with the most to spare; a grid that scrolls sideways, or has nothing to
 * spare, grows. `needs` only ever rises, so a column never gives room a value
 * in it once took, and two columns never trade the same pixels.
 */
export function widened(
  { widths, needs }: Columns,
  cut: Map<number, number>,
  drawn: number[],
  fill: number,
  overflowing: boolean,
): Columns {
  const next = [...widths];
  const need = needs.map((width, i) => Math.max(width, drawn[i], cut.get(i) ?? 0));
  let missing = 0;
  for (const [i, width] of cut) {
    if (width <= next[i]) continue;
    missing += width - next[i];
    next[i] = width;
  }
  if (!overflowing) {
    const spare = (i: number) => Math.floor(next[i] - need[i]);
    const givers = next.map((_, i) => i).filter((i) => !cut.has(i) && spare(i) > 0);
    givers.sort((a, b) => Number(b === fill) - Number(a === fill) || spare(b) - spare(a));
    for (const i of givers) {
      const given = Math.min(spare(i), missing);
      next[i] -= given;
      missing -= given;
    }
  }
  return { widths: next, needs: need };
}
