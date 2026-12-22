import type { Meta, StoryObj } from "@storybook/react-vite";
import { onPanel } from "../../../../../.storybook/onPanel";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Button } from "../../../actions/Button";
import { Dialog, DialogFooter } from "../../../overlays/Dialog";
import { Toasts } from "./Toasts";
import { toast } from "./toastStore";

const meta = {
  title: "Feedback/Toast/Toasts",
  component: Toasts,
  tags: ["layer:block", "autodocs"],
  decorators: [onPanel("Reports")],
  args: { dismissLabel: "Dismiss" },
} satisfies Meta<typeof Toasts>;

export default meta;
type Story = StoryObj<typeof meta>;

/** `toast()` from anywhere, a mutation's success too; a new receipt replaces the last. */
export const Default: Story = {
  render: (args) => (
    <>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: "Report generated.",
            body: "It is ready to download.",
            download: { label: "Download", href: "#report.pdf" },
          })
        }
      >
        Generate report
      </Button>
      <Toasts {...args} />
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Generate report" }));
    await waitFor(() => expect(canvas.getByText("Report generated.")).toBeVisible());
    await expect(canvas.getByRole("link", { name: "Download" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Dismiss" }));
    await expect(canvas.queryByText("Report generated.")).toBeNull();
  },
};

/**
 * Announced once: the region is a polite live region before any receipt, so a screen reader hears the receipt that
 * appears in it. A tap on a touch screen holds the receipt until it is dismissed; `duration` sets how long it stays
 * otherwise (WCAG 2.2.1).
 */
export const AnnouncedAndHeld: Story = {
  name: "Announced and held",
  args: { duration: 300 },
  render: (args) => (
    <>
      <Button
        variant="secondary"
        onClick={() => toast({ title: "Key rotated.", body: "The old key stops at 12:00Z." })}
      >
        Rotate key
      </Button>
      <Toasts {...args} />
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = canvas.getByRole("status");
    await expect(region).toHaveAttribute("aria-live", "polite");
    await expect(region).toBeEmptyDOMElement();
    await userEvent.click(canvas.getByRole("button", { name: "Rotate key" }));
    await waitFor(() => expect(within(region).getByText("Key rotated.")).toBeVisible());
    // A finger on the receipt: it stays past its time, until it is dismissed.
    const receipt = within(region).getByText("Key rotated.");
    receipt.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
    receipt.dispatchEvent(new PointerEvent("pointerleave", { bubbles: false, pointerType: "touch" }));
    await new Promise((done) => setTimeout(done, 450));
    await expect(within(region).getByText("Key rotated.")).toBeVisible();
    await userEvent.click(within(region).getByRole("button", { name: "Dismiss" }));
    await waitFor(() => expect(within(region).queryByText("Key rotated.")).toBeNull());
  },
};

/** At the top, for a screen whose bottom holds a composer or a Send button: the receipt never covers them. */
export const AtTheTop: Story = {
  name: "At the top",
  args: { placement: "top" },
  render: (args) => (
    <>
      <Button variant="secondary" onClick={() => toast({ title: "Message sent.", body: "Delivered to #operations." })}>
        Send message
      </Button>
      <Toasts {...args} />
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Send message" }));
    const receipt = await canvas.findByText("Message sent.");
    await waitFor(() => expect(receipt).toBeVisible());
    await expect(receipt.getBoundingClientRect().top).toBeLessThan(window.innerHeight / 2);
    await userEvent.click(canvas.getByRole("button", { name: "Dismiss" }));
  },
};

/**
 * Above a bar of the product's own at the bottom of the window, such as a composer or a player: the bar carries
 * `data-toasts-above`, and the receipt stands above it, following its height, without the product measuring it.
 */
export const AboveABar: Story = {
  name: "Above a bar",
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  render: (args) => (
    <>
      <Button variant="secondary" onClick={() => toast({ title: "Draft saved.", body: "It stays on this device." })}>
        Save draft
      </Button>
      <div
        data-toasts-above
        role="region"
        aria-label="Composer"
        style={{
          position: "fixed",
          insetInline: 0,
          bottom: 0,
          height: 96,
          borderTop: "1px solid var(--di-border)",
          background: "var(--di-bg-surface)",
        }}
      />
      <Toasts {...args} />
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Save draft" }));
    const receipt = await canvas.findByText("Draft saved.");
    await waitFor(() => expect(receipt).toBeVisible());
    const bar = canvas.getByRole("region", { name: "Composer" }).getBoundingClientRect();
    await waitFor(() => expect(canvas.getByRole("status").getBoundingClientRect().bottom).toBeLessThan(bar.top));
    await userEvent.click(canvas.getByRole("button", { name: "Dismiss" }));
  },
};

function AddMembers({ dismissLabel }: { dismissLabel: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Add members
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Add members" closeLabel="Close">
        <p>Each member gets an invitation by email.</p>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Done
          </Button>
          <Button onClick={() => toast({ title: "Member added.", body: "Nora Feld can sign in now." })}>
            Add and continue
          </Button>
        </DialogFooter>
      </Dialog>
      <Toasts dismissLabel={dismissLabel} duration={Infinity} />
    </>
  );
}

/** An action in a dialog that stays open: the receipt stands over the dialog, above its footer, and can be dismissed there. */
export const OverADialog: Story = {
  name: "Over a dialog",
  render: (args) => <AddMembers dismissLabel={args.dismissLabel} />,
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Add members" }));
    const dialog = await body.findByRole("dialog", { name: "Add members" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Add and continue" }));
    await waitFor(() => expect(within(dialog).getByText("Member added.")).toBeVisible());
    await waitFor(() =>
      expect(dialog.querySelector(".di-toast")!.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        dialog.querySelector(".di-dialog-footer")!.getBoundingClientRect().top,
      ),
    );
  },
};
