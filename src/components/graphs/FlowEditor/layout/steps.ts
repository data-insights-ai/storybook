/** Where a step of a run stands. */
export type FlowStepState = "waiting" | "running" | "done" | "failed" | "skipped";

/** One step of a flow. A step with `branches` (a condition, a parallel step) runs them side by side; they join again after it. */
export type FlowStep = {
  id: string;
  /** What kind of step it is, in the reader's words: "Condition", "Send mail". */
  kindLabel: string;
  title: string;
  /** In a run's view: where the step stands. */
  state?: FlowStepState;
  /** What is wrong with the step as it is set up; drawn as a mark and read in its name. */
  problem?: string;
  branches?: FlowBranch[];
};

/** One branch of a step: its own list of steps. Branch ids are unique in the whole flow. */
export type FlowBranch = { id: string; label: string; steps: FlowStep[] };

/** What starts the flow: drawn first, never moved. */
export type FlowTrigger = Pick<FlowStep, "id" | "kindLabel" | "title" | "state" | "problem">;

/**
 * A place in the flow, among the steps as they are now: before the step at
 * `index` in the branch `branch`, or in the main list without one. An
 * `index` equal to the list's length is its end.
 */
export type FlowPlace = { branch?: string; index: number };

/** A kind of step the palette offers. */
export type FlowKind = { kind: string; label: string };

/** A list of steps: the main list or a branch, with the steps it lies inside. */
export type FlowList = {
  branch?: string;
  steps: FlowStep[];
  /** The step that holds the branch, and that step's branch label. */
  owner?: { step: FlowStep; label: string };
  /** Ids of every step this list lies inside. */
  within: string[];
};

/** Every list of the flow, the main list first, each branch after the step that holds it. */
export function listsOf(steps: FlowStep[]): FlowList[] {
  const lists: FlowList[] = [];
  const walk = (list: FlowList) => {
    lists.push(list);
    for (const step of list.steps)
      for (const branch of step.branches ?? [])
        walk({
          branch: branch.id,
          steps: branch.steps,
          owner: { step, label: branch.label },
          within: [...list.within, step.id],
        });
  };
  walk({ steps, within: [] });
  return lists;
}

/** Where a step stands: its list and its index there. */
export function placeOf(steps: FlowStep[], id: string): { list: FlowList; index: number } | null {
  for (const list of listsOf(steps)) {
    const index = list.steps.findIndex((step) => step.id === id);
    if (index >= 0) return { list, index };
  }
  return null;
}

/**
 * Whether moving the step to the place changes the flow: never into its own
 * branches, and not to the place right before or after itself.
 */
export function canMoveTo(steps: FlowStep[], id: string, to: FlowPlace): boolean {
  const from = placeOf(steps, id);
  const target = listsOf(steps).find((list) => list.branch === to.branch);
  if (!from || !target || to.index < 0 || to.index > target.steps.length) return false;
  if (target.within.includes(id)) return false;
  return !(from.list.branch === to.branch && (to.index === from.index || to.index === from.index + 1));
}

function mapList(steps: FlowStep[], branch: string | undefined, change: (list: FlowStep[]) => FlowStep[]): FlowStep[] {
  if (branch === undefined) return change(steps);
  return steps.map((step) =>
    step.branches
      ? {
          ...step,
          branches: step.branches.map((b) =>
            b.id === branch ? { ...b, steps: change(b.steps) } : { ...b, steps: mapList(b.steps, branch, change) },
          ),
        }
      : step,
  );
}

/**
 * The flow with `step` added at the place. An index outside the list is
 * clamped to its start or its end; a branch the flow does not hold returns
 * the flow as it is.
 */
export function addFlowStep(steps: FlowStep[], step: FlowStep, at: FlowPlace): FlowStep[] {
  if (at.branch !== undefined && !listsOf(steps).some((list) => list.branch === at.branch)) return steps;
  return mapList(steps, at.branch, (list) => {
    const index = Math.min(list.length, Math.max(0, Math.trunc(at.index)));
    return [...list.slice(0, index), step, ...list.slice(index)];
  });
}

/**
 * The flow with the step moved to the place, which names the steps as they
 * are before the move (the `to` of `onMove`). A move `canMoveTo` refuses
 * returns the flow as it is.
 */
export function moveFlowStep(steps: FlowStep[], id: string, to: FlowPlace): FlowStep[] {
  const from = placeOf(steps, id);
  if (!from || !canMoveTo(steps, id, to)) return steps;
  const step = from.list.steps[from.index]!;
  const index = from.list.branch === to.branch && to.index > from.index ? to.index - 1 : to.index;
  const without = mapList(steps, from.list.branch, (list) => list.filter((s) => s.id !== id));
  return addFlowStep(without, step, { branch: to.branch, index });
}
