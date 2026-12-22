import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { useState } from "react";
import { Button } from "../../actions/Button";
import { Stack } from "../../layout/arrange/Stack";
import { Panel } from "../../layout/page/Panel";
import { Dialog, DialogFooter } from "../Dialog";
import { ConfirmConsequences, ConfirmDialog } from "./ConfirmDialog";

const meta = {
  title: "Overlays/ConfirmDialog",
  component: ConfirmDialog,
  subcomponents: { ConfirmConsequences },
  tags: ["layer:block", "autodocs"],
  args: {
    open: true,
    title: "Remove Jonas Brandt?",
    eyebrow: "Member · Northwind",
    body: "Jonas Brandt loses access to this organization and its products.",
    consequences: [],
    confirmLabel: "Remove member",
    cancelLabel: "Cancel",
    confirmText: "",
    confirmTextLabel: "",
    tone: "danger",
    busy: false,
    error: "",
    onConfirm: fn(),
    onClose: fn(),
  },
  argTypes: { tone: { control: "radio", options: ["danger", "neutral"] } },
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Removing access: the record above the title, the consequence, then the
 * question. The eyebrow takes the danger ink because `tone="danger"`.
 * Focus opens on Cancel, the choice that changes nothing.
 */
export const Remove: Story = {
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole("dialog");
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus());
    await expect(within(dialog).getByText("Member · Northwind").closest(".di-eyebrow")).toHaveClass("is-danger");
    await expectEyebrowGap(dialog.querySelector(".di-eyebrow")!);
    await expect(dialog.querySelector("svg.lucide-triangle-alert")).toBeNull();
    await readsAsDanger(dialog, within(dialog).getByRole("button", { name: "Remove member" }));
    await waitFor(() => expect(getComputedStyle(dialog).opacity).toBe("1"));
  },
};

/** A weighty but ordinary step: `tone="neutral"`, a quiet eyebrow and a primary commit. */
export const Ordinary: Story = {
  args: {
    title: "Transfer ownership to Nora Feld?",
    eyebrow: "Organization · Northwind",
    body: "Nora Feld becomes the owner. You stay an administrator and can be made owner again by her.",
    confirmLabel: "Transfer ownership",
    tone: "neutral",
  },
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole("dialog");
    await expect(within(dialog).getByText("Organization · Northwind").closest(".di-eyebrow")).not.toHaveClass(
      "is-danger",
    );
    await expect(dialog.querySelector(".di-dialog-mark")).toBeNull();
    await waitFor(() => expect(getComputedStyle(dialog).opacity).toBe("1"));
  },
};

/** The space from an eyebrow to the title under it: the one eyebrow gap, in every head. */
async function expectEyebrowGap(eyebrow: Element) {
  const probe = document.createElement("div");
  probe.style.width = "var(--di-gap-8)";
  eyebrow.parentElement!.append(probe);
  const gap = probe.getBoundingClientRect().width;
  probe.remove();
  const next = eyebrow.nextElementSibling!.getBoundingClientRect().top - eyebrow.getBoundingClientRect().bottom;
  await expect(Math.abs(next - gap)).toBeLessThan(1);
}

/** A token as the element's context paints it. */
function paintOf(within: Element, token: string) {
  const probe = document.createElement("span");
  probe.style.color = `var(${token})`;
  within.append(probe);
  const colour = getComputedStyle(probe).color;
  probe.remove();
  return colour;
}

/**
 * The danger reads in the dialog itself: the mark leads the title, and the commit, once it can act, is the filled
 * danger button (until then it is disabled like any other control).
 */
async function readsAsDanger(dialog: HTMLElement, confirm: HTMLElement) {
  const mark = dialog.querySelector(".di-dialog-mark");
  await expect(mark).not.toBeNull();
  const red = getComputedStyle(mark!).color;
  const title = dialog.querySelector(".di-dialog-title")!.getBoundingClientRect();
  const markBox = mark!.getBoundingClientRect();
  await expect(Math.abs(markBox.top + markBox.height / 2 - (title.top + title.height / 2))).toBeLessThanOrEqual(2);
  await expect(getComputedStyle(confirm).backgroundColor).not.toBe(getComputedStyle(dialog).backgroundColor);
  const ground = (confirm as HTMLButtonElement).disabled ? "--di-bg-disabled" : "--di-status-danger-dot";
  // The ground eases in with the theme and the state, so it is read once it has settled.
  const expected = paintOf(confirm, ground);
  await waitFor(() => expect(getComputedStyle(confirm).backgroundColor).toBe(expected));
  return red;
}

/**
 * Irreversible: the name has to be typed before the button acts. Until
 * then the button is disabled like any other control; the mark at the title
 * and the eyebrow say the dialog is destructive, and once the name is typed
 * the commit is the filled danger button.
 */
export const TypeToConfirm: Story = {
  args: {
    title: "Delete workspace Field Research?",
    eyebrow: "Workspace · Northwind",
    body: "The workspace and its data are deleted for everyone.",
    consequences: ["All cases and reports in it are deleted", "Its API keys stop working"],
    confirmLabel: "Delete workspace",
    confirmText: "Field Research",
    confirmTextLabel: "Type Field Research to confirm",
  },
  play: async ({ args, canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: "Delete workspace" });
    await expect(confirm).toBeDisabled();
    const red = await readsAsDanger(dialog, confirm);
    const cancel = within(dialog).getByRole("button", { name: "Cancel" });
    await expect(getComputedStyle(confirm).borderTopColor).not.toBe(getComputedStyle(cancel).borderTopColor);
    await expect(getComputedStyle(confirm).color).not.toBe(getComputedStyle(cancel).color);
    await expect(red).not.toBe(getComputedStyle(within(dialog).getByRole("heading")).color);
    await userEvent.type(within(dialog).getByLabelText("Type Field Research to confirm"), "Field Research");
    await expect(confirm).toBeEnabled();
    const filled = paintOf(confirm, "--di-status-danger-dot");
    await waitFor(() => expect(getComputedStyle(confirm).backgroundColor).toBe(filled));
    await userEvent.click(confirm);
    await expect(args.onConfirm).toHaveBeenCalled();
    await waitFor(() => expect(getComputedStyle(dialog).opacity).toBe("1"));
  },
};

function DeleteAgain() {
  const [open, setOpen] = useState(false);
  return (
    <Panel title="Workspace" heading={2}>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Delete workspace
      </Button>
      <ConfirmDialog
        open={open}
        title="Delete workspace Field Research?"
        body="The workspace and its data are deleted for everyone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        confirmText="Field Research"
        confirmTextLabel="Type Field Research to confirm"
        onConfirm={() => setOpen(false)}
        onClose={() => setOpen(false)}
      />
    </Panel>
  );
}

/** Asked a second time, the question starts over: the name typed for the last answer is gone and the button waits again. */
export const AskedAgain: StoryObj = {
  render: () => <DeleteAgain />,
  play: async ({ canvasElement }) => {
    const opener = within(canvasElement).getByRole("button", { name: "Delete workspace" });
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(opener);
    await userEvent.type(body.getByLabelText("Type Field Research to confirm"), "Field Research");
    await userEvent.click(body.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    await userEvent.click(opener);
    await expect(body.getByLabelText("Type Field Research to confirm")).toHaveValue("");
    await expect(body.getByRole("button", { name: "Delete" })).toBeDisabled();
    await waitFor(() => expect(getComputedStyle(body.getByRole("dialog")).opacity).toBe("1"));
  },
};

function ForgetDevice() {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState("none");
  const choose = (next: string) => {
    setAnswer(next);
    setOpen(false);
  };
  return (
    <Panel title="This device" heading={2}>
      <Stack gap={12}>
        <p>Answer: {answer}</p>
        <Button variant="danger" onClick={() => setOpen(true)}>
          Forget this device
        </Button>
      </Stack>
      <Dialog
        open={open}
        onClose={() => choose("cancel")}
        placement="center"
        tone="danger"
        eyebrow="Device · Laptop, Graz"
        title="Forget this device?"
      >
        <p>Its keys are deleted.</p>
        <ConfirmConsequences
          items={["Messages kept only on this device are lost", "Signing in again needs the recovery key"]}
        />
        <DialogFooter>
          <Button variant="ghost" data-autofocus onClick={() => choose("cancel")}>
            Cancel
          </Button>
          <Button variant="secondary" onClick={() => choose("sign out")}>
            Only sign out
          </Button>
          <Button variant="danger" onClick={() => choose("forget")}>
            Forget this device
          </Button>
        </DialogFooter>
      </Dialog>
    </Panel>
  );
}

/**
 * A question with a third answer is a `Dialog` in the centre: closing it is
 * "no", and each other answer is a button of its own. `ConfirmConsequences`
 * states what follows as a `ConfirmDialog` does.
 */
export const AThirdAnswer: StoryObj = {
  render: () => <ForgetDevice />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Forget this device" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", {
      name: "Forget this device?",
    });
    await expect(within(dialog).getAllByRole("listitem")).toHaveLength(2);
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus());
    await userEvent.click(within(dialog).getByRole("button", { name: "Only sign out" }));
    await expect(canvas.getByText("Answer: sign out")).toBeVisible();
  },
};
