import { expect, test } from "vitest";
import { chosenOf, rangeOf, withRows } from "./selection";

const keys = ["a", "b", "c", "d"];
const onChange = () => {};
const of = (selected: string[], disabled: string[] = []) => ({
  keys,
  selected: new Set(selected),
  onChange,
  isDisabled: (key: string) => disabled.includes(key),
});

test("the head's box stands for the rows that can be chosen", () => {
  expect(chosenOf(of([]))).toBe("none");
  expect(chosenOf(of(["a"]))).toBe("some");
  expect(chosenOf(of(keys))).toBe("all");
  expect(chosenOf(of(["a", "b", "c"], ["d"]))).toBe("all");
  expect(chosenOf(of(["elsewhere"]))).toBe("none");
});

test("choosing rows passes over a disabled one and keeps what the table does not hold", () => {
  expect([...withRows(of(["elsewhere"], ["b"]), keys, true)]).toEqual(["elsewhere", "a", "c", "d"]);
  expect([...withRows(of(["elsewhere", "a", "b"], ["b"]), keys, false)]).toEqual(["elsewhere", "b"]);
});

test("a range runs either way, and starts over where its first row is gone or nothing is chosen", () => {
  expect(rangeOf(of(["b"]), "b", "d")).toEqual(["b", "c", "d"]);
  expect(rangeOf(of(["d"]), "d", "b")).toEqual(["b", "c", "d"]);
  expect(rangeOf(of(["a"]), undefined, "c")).toEqual(["c"]);
  expect(rangeOf(of(["a"]), "gone", "c")).toEqual(["c"]);
  expect(rangeOf(of([]), "a", "c")).toEqual(["c"]);
});
