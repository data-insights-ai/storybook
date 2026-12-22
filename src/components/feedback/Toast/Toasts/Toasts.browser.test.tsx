import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { Dialog, DialogFooter } from "../../../overlays/Dialog";
import { Toasts } from "./Toasts";
import { currentToast, dismissToast, toast } from "./toastStore";

let root: Root;

beforeEach(() => {
  document.body.innerHTML = "<div></div><button>Before</button>";
  root = createRoot(document.querySelector("div")!);
});

afterEach(() => {
  flushSync(() => dismissToast());
  root.unmount();
  document.body.replaceChildren();
});

const mount = (duration: number) => flushSync(() => root.render(<Toasts dismissLabel="Dismiss" duration={duration} />));
const show = (title: string, action?: { label: string; onClick: () => void }) =>
  flushSync(() => toast({ title, action }));
const past = (ms: number) => new Promise((done) => setTimeout(done, ms));
const before = () => document.querySelector<HTMLElement>("body > button")!;
const close = () => document.querySelector<HTMLElement>(".di-toast-close")!;

test("a receipt shown by a receipt's action stays", async () => {
  mount(6000);
  show("Saved.", { label: "Send", onClick: () => toast({ title: "Sent." }) });
  await userEvent.click(page.getByRole("button", { name: "Send" }));
  await expect.element(page.getByText("Sent.")).toBeVisible();
  expect(currentToast()?.title).toBe("Sent.");
});

test("a receipt stays while the focus is in it, wherever the pointer goes", async () => {
  mount(200);
  show("Saved.");
  close().focus();
  await userEvent.hover(page.getByText("Saved."));
  await userEvent.unhover(page.getByText("Saved."));
  await past(400);
  expect(currentToast()?.title).toBe("Saved.");
  before().focus();
  await past(400);
  expect(currentToast()).toBeUndefined();
});

test("a receipt that replaces another under a resting pointer is held too", async () => {
  mount(1500);
  show("Saved.");
  await userEvent.hover(page.getByText("Saved."));
  show("Sent.");
  await past(1800);
  expect(currentToast()?.title).toBe("Sent.");
});

test("the focus goes to the receipt that takes the place, else back", async () => {
  mount(6000);
  before().focus();
  show("Saved.");
  close().focus();
  show("Sent.");
  await expect.poll(() => document.activeElement).toBe(close());
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.activeElement).toBe(before());
  expect(currentToast()).toBeUndefined();
});

test("a receipt without an end stays until it is dismissed", async () => {
  mount(Infinity);
  show("Saved.");
  await past(100);
  expect(currentToast()?.title).toBe("Saved.");
});

test("over a modal dialog a receipt is seen and used above the footer, and goes on in the page", async () => {
  const at = (open: boolean) => (
    <>
      <Toasts dismissLabel="Dismiss" />
      <Dialog open={open} title="Record" onClose={() => {}}>
        <p>Body</p>
        <DialogFooter>
          <button>Save</button>
        </DialogFooter>
      </Dialog>
    </>
  );
  flushSync(() => root.render(at(true)));
  const dialog = document.querySelector("dialog")!;
  await Promise.all(dialog.getAnimations().map((animation) => animation.finished));
  await expect.poll(() => dialog.querySelector('[role="status"]')).not.toBeNull();
  show("Saved.");
  const box = close().getBoundingClientRect();
  expect(close().contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))).toBe(true);
  await expect
    .poll(() => document.querySelector(".di-toast")!.getBoundingClientRect().bottom)
    .toBeLessThanOrEqual(document.querySelector(".di-dialog-footer")!.getBoundingClientRect().top);
  flushSync(() => root.render(at(false)));
  await expect.poll(() => close().closest("dialog")).toBeNull();
  await userEvent.click(close());
  expect(currentToast()).toBeUndefined();
});
