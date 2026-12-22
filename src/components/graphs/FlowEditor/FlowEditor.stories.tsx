import { useState, type ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { Panel } from "../../layout/page/Panel";
import { addFlowStep, FlowEditor, flowEditorLabels, moveFlowStep, type FlowPlace } from "./FlowEditor";
import { nestedSteps, runSteps, runTrigger, sampleKinds, sampleSteps, sampleTrigger } from "./flowEditor.sample";

type Props = ComponentProps<typeof FlowEditor> & { title: string; editable: boolean; ignoreMoves: boolean };

/** Holds the steps and the selection the way a product does, so an add, a move and a click show. */
function Editing({
  title,
  editable,
  ignoreMoves,
  steps: initial,
  selected: initialSelected,
  onSelect,
  onAdd,
  onMove,
  ...props
}: Props) {
  const [steps, setSteps] = useState(initial);
  const [selected, setSelected] = useState(initialSelected);
  const [count, setCount] = useState(0);
  const add = (kind: string, at: FlowPlace) => {
    const label = sampleKinds.find((k) => k.kind === kind)?.label ?? kind;
    setSteps((current) =>
      addFlowStep(current, { id: `new-${count}`, kindLabel: label, title: `New ${label.toLowerCase()}` }, at),
    );
    setCount(count + 1);
    onAdd?.(kind, at);
  };
  const move = (id: string, to: FlowPlace) => {
    if (!ignoreMoves) setSteps((current) => moveFlowStep(current, id, to));
    onMove?.(id, to);
  };
  return (
    <Panel title={title} heading={2}>
      <FlowEditor
        {...props}
        steps={steps}
        selected={selected}
        onSelect={(id) => {
          setSelected(id);
          onSelect?.(id);
        }}
        onAdd={editable ? add : undefined}
        onMove={editable ? move : undefined}
      />
    </Panel>
  );
}

const meta = {
  title: "Graphs/FlowEditor",
  component: FlowEditor,
  tags: ["layer:block", "autodocs", "pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  args: {
    title: "Invoice approval",
    editable: true,
    ignoreMoves: false,
    label: "Steps of the workflow",
    steps: sampleSteps,
    trigger: sampleTrigger,
    kinds: sampleKinds,
    height: 640,
    labels: flowEditorLabels.en,
    onSelect: fn(),
    onAdd: fn(),
    onMove: fn(),
  },
  argTypes: {
    title: { control: "text" },
    editable: { control: "boolean" },
    ignoreMoves: { control: "boolean" },
    label: { control: "text" },
    height: { control: { type: "number", min: 320, step: 40 } },
    steps: { control: "object" },
    trigger: { control: "object" },
    kinds: { control: "object" },
    labels: { control: false },
  },
  render: (args) => <Editing {...args} />,
} satisfies Meta<Props>;

export default meta;
type Story = StoryObj<typeof meta>;

// A step is named by its title, then its kind, state and problem.
const step = (canvas: HTMLElement, title: string) =>
  within(canvas).getByRole("button", { name: (name) => name === title || name.startsWith(`${title} `) });

// What the polite live region last said.
const announced = (canvas: HTMLElement) => canvas.querySelector("[aria-live=polite]")?.textContent;

const titles = (canvas: HTMLElement) =>
  [...canvas.querySelectorAll<HTMLElement>("[data-flow-node] .di-flow-node-title")].map((node) => node.textContent);

/**
 * A workflow being built: a trigger, a condition whose two branches join
 * again, a parallel step with an empty branch. Every drop point is an
 * "Add step" button that opens the kinds; each step's menu moves it up,
 * down or to another branch; the arrow keys move between the steps.
 */
export const Build: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("group", { name: "Steps of the workflow" })).toBeVisible();

    await userEvent.click(step(canvasElement, "Amount over 5,000"));
    await expect(args.onSelect).toHaveBeenLastCalledWith("check");
    await waitFor(() => expect(step(canvasElement, "Amount over 5,000")).toHaveAttribute("aria-pressed", "true"));

    // An empty branch takes its first step through its drop point's menu.
    await userEvent.click(canvas.getByRole("button", { name: "Add step at the start of Tell both teams: Chat" }));
    await userEvent.click(await within(document.body).findByRole("menuitem", { name: "Approval" }));
    await expect(args.onAdd).toHaveBeenLastCalledWith("approval", { branch: "notify-chat", index: 0 });
    await waitFor(() => expect(step(canvasElement, "New approval")).toBeVisible());
    await expect(announced(canvasElement)).toBe("Added New approval at position 1 of Tell both teams: Chat");

    // The menu moves a step down without a drag.
    await userEvent.click(canvas.getByRole("button", { name: "Actions for Read the invoice" }));
    await userEvent.click(await within(document.body).findByRole("menuitem", { name: /Move down/ }));
    await expect(args.onMove).toHaveBeenLastCalledWith("extract", { index: 2 });
    await waitFor(() =>
      expect(titles(canvasElement).slice(0, 3)).toEqual(["Invoice received", "Amount over 5,000", "Ask finance"]),
    );
    await expect(announced(canvasElement)).toBe("Moved Read the invoice to position 2 of Main flow");

    // Arrow keys go to the nearest step that way; Alt with an arrow moves the focused step.
    step(canvasElement, "Archive the PDF").focus();
    await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
    await expect(args.onMove).toHaveBeenLastCalledWith("archive", { index: 2 });
    await waitFor(() => expect(document.activeElement).toBe(step(canvasElement, "Archive the PDF")));
    await expect(announced(canvasElement)).toBe("Moved Archive the PDF to position 3 of Main flow");
    await userEvent.keyboard("{ArrowUp}");
    await expect(document.activeElement).toBe(step(canvasElement, "Read the invoice"));
    await userEvent.keyboard("{Control>}{ArrowDown}{/Control}");
    await expect(document.activeElement).toBe(step(canvasElement, "Read the invoice"));
    await userEvent.keyboard("{Enter}");
    await expect(args.onSelect).toHaveBeenLastCalledWith("extract");
  },
};

/** "Move to branch" lists every other list; a step goes to its end. A step's own branches are not offered. */
export const MoveToBranch: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(document.body);
    await userEvent.click(canvas.getByRole("button", { name: "Actions for Amount over 5,000" }));
    await userEvent.click(await body.findByRole("menuitem", { name: "Move to branch" }));
    await expect(body.queryByRole("menuitem", { name: "Amount over 5,000: Yes" })).toBeNull();
    await userEvent.keyboard("{Escape}");
    await userEvent.keyboard("{Escape}");

    await userEvent.click(canvas.getByRole("button", { name: "Actions for Book the invoice" }));
    await userEvent.click(await body.findByRole("menuitem", { name: "Move to branch" }));
    await userEvent.click(await body.findByRole("menuitem", { name: "Tell both teams: Chat" }));
    await expect(args.onMove).toHaveBeenLastCalledWith("book", { branch: "notify-chat", index: 0 });
    await waitFor(() => expect(canvas.getByRole("button", { name: "Add step after Book the invoice" })).toBeVisible());
  },
};

function dragTo(source: Element, target: Element) {
  const data = new DataTransfer();
  source.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: data }));
  return async () => {
    await waitFor(() => expect(target.closest(".di-flow-drop")).toHaveClass("is-target"));
    target.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: data }));
    target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: data }));
    source.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer: data }));
  };
}

/**
 * A kind from the palette is dragged onto a drop point; a placed step is
 * dragged onto another. While a step is dragged, the places that would
 * not change the flow (beside itself, inside its own branches) hide.
 */
export const Drag: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const drop = (name: string) => canvas.getByRole("button", { name }).closest(".di-flow-drop")!;

    await dragTo(
      canvas.getByRole("button", { name: "Add Condition at the end" }),
      drop("Add step after Read the invoice"),
    )();
    await expect(args.onAdd).toHaveBeenLastCalledWith("condition", { index: 1 });
    await waitFor(() => expect(step(canvasElement, "New condition")).toBeVisible());

    const archive = step(canvasElement, "Archive the PDF");
    const finish = dragTo(archive, drop("Add step at the start of Amount over 5,000: No"));
    // The place after the parallel step is right before the step dragged: it hides, and its button with it.
    await waitFor(() => expect(canvasElement.querySelector('[data-drop=":4"]')).toHaveClass("is-off"));
    await finish();
    await expect(args.onMove).toHaveBeenLastCalledWith("archive", { branch: "check-no", index: 0 });
    await waitFor(() => expect(canvasElement.querySelector(".di-flow.is-dragging")).toBeNull());
  },
};

/** A palette button adds its kind at the end of the main list: the palette without a drag. */
export const AddFromThePalette: Story = {
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Add Send mail at the end" }));
    await expect(args.onAdd).toHaveBeenLastCalledWith("mail", { index: 4 });
    await waitFor(() => expect(titles(canvasElement).at(-1)).toBe("New send mail"));
  },
};

/**
 * A run of the flow: each step shows where it stands, and the mail that
 * failed carries its problem. Nothing moves and no drop points show.
 */
export const Run: Story = {
  args: { title: "Run of invoice approval", editable: false, steps: runSteps, trigger: runTrigger, selected: "mail" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(step(canvasElement, "Mail the requester")).toHaveAccessibleName(
      "Mail the requester Send mail Failed Problem: The requester has no address",
    );
    await expect(canvas.queryByRole("button", { name: /^Add step/ })).toBeNull();
    await expect(canvas.queryByRole("button", { name: /^Actions for/ })).toBeNull();
    await expect(step(canvasElement, "Archive the PDF")).not.toHaveAttribute("draggable");
  },
};

/** Branches nest four deep and still stand side by side; the view shows the top of a flow too long to fit. */
export const Nested: Story = {
  args: { title: "Customer check", steps: nestedSteps, trigger: undefined },
  play: async ({ canvasElement }) => {
    await expect(step(canvasElement, "Send a reminder")).toBeInTheDocument();
    await expect(step(canvasElement, "Customer known")).toBeVisible();
  },
};

const LONG = "Amount above the limit the finance department set for this supplier in the current year";

/** A title or a branch label longer than its column ends in an ellipsis, and the pointer reads it whole. */
export const LongNames: Story = {
  args: {
    steps: [
      {
        id: "long",
        kindLabel: "Condition",
        title: LONG,
        branches: [
          { id: "long-yes", label: LONG, steps: [] },
          { id: "long-no", label: LONG, steps: [] },
        ],
      },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(step(canvasElement, LONG)).toBeVisible();
    await expect(canvasElement.querySelector('[data-flow-node="long"] .di-flow-node-title')).toHaveAttribute(
      "title",
      LONG,
    );
    const [yes, no] = [...canvasElement.querySelectorAll<HTMLElement>(".di-flow-branch")];
    await expect(yes!.getBoundingClientRect().right).toBeLessThanOrEqual(no!.getBoundingClientRect().left);
    await expect(yes).toHaveAttribute("title", LONG);
  },
};

/**
 * A caller that turns a move down keeps its steps as they were: nothing is
 * announced, and a later change of the flow does not pull the focus back to
 * the step the move was asked for.
 */
export const MoveNotApplied: Story = {
  args: { ignoreMoves: true },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    step(canvasElement, "Archive the PDF").focus();
    await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
    await expect(args.onMove).toHaveBeenLastCalledWith("archive", { index: 2 });
    await expect(announced(canvasElement)).toBe("");

    const palette = canvas.getByRole("button", { name: "Add Action at the end" });
    await userEvent.click(palette);
    await waitFor(() => expect(titles(canvasElement).at(-1)).toBe("New action"));
    await expect(document.activeElement).toBe(palette);
    await expect(announced(canvasElement)).toBe("Added New action at position 5 of Main flow");
  },
};
