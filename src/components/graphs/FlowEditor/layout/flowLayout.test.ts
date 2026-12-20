import { expect, test } from "vitest";
import { nestedSteps, sampleSteps, sampleTrigger } from "../flowEditor.sample";
import { dropKey, layoutFlow, NODE_H } from "./flowLayout";

test("the flow runs from top to bottom: the trigger first, each step below the one before", () => {
  const layout = layoutFlow(sampleSteps, sampleTrigger);
  const y = (id: string) => layout.nodes.find((node) => node.id === id)?.y ?? NaN;
  expect(y("trigger")).toBe(NODE_H / 2);
  expect(y("extract")).toBeGreaterThan(y("trigger"));
  expect(y("check")).toBeGreaterThan(y("extract"));
  expect(y("approve")).toBeGreaterThan(y("check"));
  expect(y("notify")).toBeGreaterThan(y("approve"));
  expect(y("archive")).toBeGreaterThan(y("mail"));
});

test("branches stand side by side under their step and join again on its line", () => {
  const layout = layoutFlow(sampleSteps, sampleTrigger);
  const at = (id: string) => layout.nodes.find((node) => node.id === id)!;
  expect(at("approve").y).toBe(at("book").y);
  expect(at("approve").x).toBeLessThan(at("check").x);
  expect(at("book").x).toBeGreaterThan(at("check").x);
  expect(at("archive").x).toBe(at("check").x);
  expect(layout.joins.every((join) => join.x === 0)).toBe(true);
  expect(layout.labels.map((label) => label.text)).toEqual(["Yes", "No", "Mail", "Chat"]);
});

test("every list has a drop point before, between and after its steps, an empty branch one", () => {
  const layout = layoutFlow(sampleSteps, sampleTrigger);
  const keys = layout.drops.map((drop) => drop.key);
  for (const index of [0, 1, 2, 3, 4]) expect(keys).toContain(dropKey({ index }));
  expect(keys).toContain(dropKey({ branch: "notify-chat", index: 0 }));
  expect(keys).not.toContain(dropKey({ branch: "notify-chat", index: 1 }));
  expect(layoutFlow(sampleSteps, sampleTrigger, false).drops).toEqual([]);
});

test("the reading order walks each branch to its end before the next", () => {
  const order = layoutFlow(sampleSteps).order.map((item) => ("place" in item ? item.key : item.id));
  expect(order.indexOf("approve")).toBeLessThan(order.indexOf("check-no:0"));
  expect(order.indexOf("check-yes:1")).toBeLessThan(order.indexOf("book"));
});

test("nested branches never overlap, four deep", () => {
  const layout = layoutFlow(nestedSteps);
  const nodes = layout.nodes;
  for (const a of nodes)
    for (const b of nodes) if (a !== b && a.y === b.y) expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual(224 + 2 * 44);
  for (const node of nodes) {
    expect(node.x).toBeGreaterThanOrEqual(layout.box.left);
    expect(node.x).toBeLessThanOrEqual(layout.box.right);
  }
});
