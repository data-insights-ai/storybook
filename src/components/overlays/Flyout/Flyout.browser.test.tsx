import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { useState } from "react";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { Dialog } from "../Dialog";
import { Tooltip } from "../Tooltip";
import { Flyout, FlyoutItem, FlyoutItems, FlyoutTrigger } from "./Flyout";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function Latest() {
  const [open, setOpen] = useState(false);
  return (
    <Flyout id="latest" title="Latest" open={open} onOpenChange={setOpen}>
      <FlyoutTrigger>
        <button onClick={() => setOpen(!open)}>Bell</button>
      </FlyoutTrigger>
      <Tooltip label="Hide them all">
        <button>Hide</button>
      </Tooltip>
      <FlyoutItems label="Notifications" unreadLabel="unread">
        <FlyoutItem title="Key rotated" time="09:12" onSelect={() => setOpen(false)} />
      </FlyoutItems>
    </Flyout>
  );
}

function mount(inDialog = false) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      inDialog ? (
        <Dialog open title="Record" placement="center" size="lg" onClose={() => {}}>
          <Latest />
        </Dialog>
      ) : (
        <Latest />
      ),
    ),
  );
  return page.getByRole("button", { name: "Bell" });
}

test("an entry that closes the panel returns the focus to the trigger", async () => {
  const bell = mount();
  await userEvent.click(bell);
  (page.getByRole("button", { name: "Key rotated 09:12" }).element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(bell).toHaveFocus();
});

test("a press in the dialog the panel stands in closes the panel", async () => {
  await userEvent.click(mount(true));
  await expect.element(page.getByText("Key rotated")).toBeVisible();
  await userEvent.click(page.getByRole("heading", { name: "Record" }));
  await expect.element(page.getByText("Key rotated")).not.toBeInTheDocument();
});

test("a tooltip in the panel lies over it", async () => {
  await userEvent.click(mount());
  await userEvent.hover(page.getByRole("button", { name: "Hide" }));
  const label = page.getByText("Hide them all");
  await expect.element(label).toBeVisible();
  expect(label.element().closest("[popover]")).not.toBeNull();
});
