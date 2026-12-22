import { describe, expect, it } from "vitest";
import { widened } from "./widened";

const start = (widths: number[], needs = widths.map(() => 0)) => ({ widths, needs });

describe("widened", () => {
  it("takes the room from the filling column first", () => {
    const next = widened(start([80, 300, 200]), new Map([[0, 100]]), [70, 160, 50], 1, false);
    expect(next.widths).toEqual([100, 280, 200]);
  });

  it("takes it from the column with the most to spare when none fills", () => {
    const next = widened(start([400, 80, 200]), new Map([[1, 96]]), [90, 80, 190], -1, false);
    expect(next.widths).toEqual([384, 96, 200]);
  });

  it("grows the grid by what no column can spare", () => {
    const next = widened(start([100, 80]), new Map([[1, 100]]), [95, 80], -1, false);
    expect(next.widths).toEqual([95, 100]);
  });

  it("only grows a grid that scrolls sideways", () => {
    expect(widened(start([400, 80]), new Map([[1, 96]]), [90, 80], 0, true).widths).toEqual([400, 96]);
  });

  it("never takes back what a value scrolled out of view needed", () => {
    const first = widened(start([200, 80]), new Map([[1, 120]]), [100, 80], -1, false);
    expect(first.widths).toEqual([160, 120]);
    // The long value has left the rows drawn; its column keeps its width all the same.
    const second = widened(first, new Map([[0, 180]]), [100, 60], -1, false);
    expect(second.widths).toEqual([180, 120]);
  });
});
