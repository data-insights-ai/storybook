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
