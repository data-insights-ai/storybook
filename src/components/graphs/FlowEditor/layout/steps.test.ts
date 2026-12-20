import { expect, test } from "vitest";
import { nestedSteps, sampleSteps } from "../flowEditor.sample";
import { addFlowStep, canMoveTo, listsOf, moveFlowStep, placeOf } from "./steps";

const ids = (steps: { id: string }[]) => steps.map((step) => step.id);

test("the lists are the main list first, then each branch after the step that holds it", () => {
  const lists = listsOf(sampleSteps);
  expect(lists.map((list) => list.branch)).toEqual([undefined, "check-yes", "check-no", "notify-mail", "notify-chat"]);
  expect(lists[1]?.owner?.step.id).toBe("check");
  expect(listsOf(nestedSteps).find((list) => list.branch === "l4-yes")?.within).toEqual(["l1", "l2", "l3", "l4"]);
});

test("a step is added before the step at the index, or at the end of a branch", () => {
  const step = { id: "new", kindLabel: "Action", title: "New" };
  const top = addFlowStep(sampleSteps, step, { index: 1 });
  expect(ids(top)).toEqual(["extract", "new", "check", "notify", "archive"]);
  const inBranch = addFlowStep(sampleSteps, step, { branch: "notify-chat", index: 0 });
  expect(placeOf(inBranch, "new")).toMatchObject({ list: { branch: "notify-chat" }, index: 0 });
  expect(ids(sampleSteps)).toEqual(["extract", "check", "notify", "archive"]);
});

test("a move names the place among the steps before the move", () => {
  const down = moveFlowStep(sampleSteps, "extract", { index: 2 });
  expect(ids(down)).toEqual(["check", "extract", "notify", "archive"]);
  const up = moveFlowStep(sampleSteps, "archive", { index: 0 });
  expect(ids(up)).toEqual(["archive", "extract", "check", "notify"]);
  const across = moveFlowStep(sampleSteps, "book", { branch: "check-yes", index: 1 });
  expect(placeOf(across, "book")).toMatchObject({ list: { branch: "check-yes" }, index: 1 });
  expect(placeOf(across, "approve")).toMatchObject({ list: { branch: "check-yes" }, index: 0 });
});

test("a step never moves into its own branches, and a move to where it stands changes nothing", () => {
  expect(canMoveTo(sampleSteps, "check", { branch: "check-yes", index: 0 })).toBe(false);
  expect(canMoveTo(nestedSteps, "l1", { branch: "l4-no", index: 0 })).toBe(false);
  expect(canMoveTo(sampleSteps, "check", { index: 1 })).toBe(false);
  expect(canMoveTo(sampleSteps, "check", { index: 2 })).toBe(false);
  expect(canMoveTo(sampleSteps, "check", { index: 3 })).toBe(true);
  expect(canMoveTo(sampleSteps, "check", { branch: "nowhere", index: 0 })).toBe(false);
  expect(moveFlowStep(sampleSteps, "check", { branch: "check-no", index: 0 })).toBe(sampleSteps);
});

test("a step is added deep in nested branches, and the lists around it stay as they were", () => {
  const step = { id: "new", kindLabel: "Action", title: "New" };
  const added = addFlowStep(nestedSteps, step, { branch: "l4-yes", index: 1 });
  expect(placeOf(added, "new")).toMatchObject({ list: { branch: "l4-yes" }, index: 1 });
  expect(ids(listsOf(added).find((list) => list.branch === "l4-yes")!.steps)).toEqual(["remind", "new"]);
  expect(ids(listsOf(added).find((list) => list.branch === "l2-b")!.steps)).toEqual(["match"]);
  const empty = addFlowStep(nestedSteps, step, { branch: "l4-no", index: 0 });
  expect(placeOf(empty, "new")).toMatchObject({
    list: { branch: "l4-no", within: ["l1", "l2", "l3", "l4"] },
    index: 0,
  });
});

test("an add to a branch the flow does not hold changes nothing; an index outside the list is clamped", () => {
  const step = { id: "new", kindLabel: "Action", title: "New" };
  expect(addFlowStep(nestedSteps, step, { branch: "nowhere", index: 0 })).toBe(nestedSteps);
  expect(placeOf(addFlowStep(nestedSteps, step, { index: 99 }), "new")?.index).toBe(nestedSteps.length);
  expect(placeOf(addFlowStep(nestedSteps, step, { index: -3 }), "new")?.index).toBe(0);
  expect(placeOf(addFlowStep(nestedSteps, step, { branch: "l3-no", index: 5 }), "new")).toMatchObject({
    list: { branch: "l3-no" },
    index: 0,
  });
});

test("a step moves out of a nested branch into the main list, and between nested lists", () => {
  const out = moveFlowStep(nestedSteps, "remind", { index: 1 });
  expect(ids(out)).toEqual(["l1", "remind", "done"]);
  expect(listsOf(out).find((list) => list.branch === "l4-yes")!.steps).toEqual([]);

  const across = moveFlowStep(nestedSteps, "match", { branch: "l3-no", index: 0 });
  expect(placeOf(across, "match")).toMatchObject({ list: { branch: "l3-no" }, index: 0 });
  expect(listsOf(across).find((list) => list.branch === "l2-b")!.steps).toEqual([]);

  const up = moveFlowStep(nestedSteps, "create", { branch: "l4-yes", index: 0 });
  expect(ids(listsOf(up).find((list) => list.branch === "l4-yes")!.steps)).toEqual(["create", "remind"]);
});

test("a move to a later index in the same branch lands before the step that stood there", () => {
  const branch = {
    id: "b",
    label: "B",
    steps: ["a", "b", "c", "d"].map((id) => ({ id, kindLabel: "Action", title: id })),
  };
  const steps = [{ id: "fork", kindLabel: "Parallel", title: "Fork", branches: [branch] }];
  const moved = moveFlowStep(steps, "a", { branch: "b", index: 3 });
  expect(ids(listsOf(moved).find((list) => list.branch === "b")!.steps)).toEqual(["b", "c", "a", "d"]);
  const toEnd = moveFlowStep(steps, "b", { branch: "b", index: 4 });
  expect(ids(listsOf(toEnd).find((list) => list.branch === "b")!.steps)).toEqual(["a", "c", "d", "b"]);
});

test("a move canMoveTo refuses returns the nested flow itself", () => {
  expect(moveFlowStep(nestedSteps, "l2", { branch: "l4-yes", index: 0 })).toBe(nestedSteps);
  expect(moveFlowStep(nestedSteps, "remind", { branch: "l4-yes", index: 1 })).toBe(nestedSteps);
  expect(moveFlowStep(nestedSteps, "unknown", { index: 0 })).toBe(nestedSteps);
});
