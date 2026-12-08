import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { userEvent } from "vitest/browser";
import "../../../styles/styles.css";
import { Dialog } from "./Dialog";
import { ConfirmDialog } from "../ConfirmDialog";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

test("the close button is its whole hit area, at least 24px, and leaves the head its inset", () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <Dialog open title="New role" closeLabel="Close" onClose={() => {}}>
        <p>Body</p>
      </Dialog>,
    ),
  );
  const close = document.querySelector(".di-dialog-close")!.getBoundingClientRect();
  const icon = document.querySelector(".di-dialog-close > svg")!.getBoundingClientRect();
  const row = document.querySelector(".di-dialog-title-row")!.getBoundingClientRect();
  expect(close.width).toBeGreaterThanOrEqual(24);
  expect(close.height).toBeGreaterThanOrEqual(32);
  expect(Math.round(icon.right)).toBe(Math.round(row.right));
});

test("a confirmation closed inside a dialog leaves the dialog open", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  let closed = 0;
  const render = (asking: boolean) =>
    flushSync(() =>
      root!.render(
        <Dialog
          open
          title="Record"
          closeLabel="Close"
          onClose={() => {
            closed++;
          }}
        >
          <ConfirmDialog
            open={asking}
            title="Delete it?"
            body="It cannot be undone."
            confirmLabel="Delete"
            cancelLabel="Cancel"
            onConfirm={() => {}}
            onClose={() => {}}
          />
        </Dialog>,
      ),
    );
  render(true);
  const confirmation = document.querySelectorAll<HTMLDialogElement>("dialog.di-dialog")[1]!;
  // The close event comes as a task of its own after close().
  const done = new Promise((resolve) => {
    confirmation.addEventListener("close", resolve, { once: true });
  });
  render(false);
  await done;
  expect(closed).toBe(0);
  expect(document.querySelectorAll<HTMLDialogElement>("dialog.di-dialog")[0]?.open).toBe(true);
});

test("a required dialog stays open after two Escapes and a close by the browser", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  let closed = 0;
  flushSync(() =>
    root!.render(
      <Dialog
        open
        dismissal="required"
        placement="center"
        title="Update required"
        closeLabel="Close"
        onClose={() => {
          closed++;
        }}
      >
        <p>Body</p>
      </Dialog>,
    ),
  );
  const dialog = document.querySelector<HTMLDialogElement>("dialog.di-dialog")!;
  expect(dialog.getAttribute("role")).toBe("alertdialog");
  expect(dialog.getAttribute("closedby")).toBe("none");
  expect(dialog.querySelector(".di-dialog-close")).toBeNull();
  await userEvent.keyboard("{Escape}");
  await userEvent.keyboard("{Escape}");
  expect(dialog.open).toBe(true);
  // Whatever closes it all the same, it opens again.
  const reopened = new Promise((resolve) => {
    dialog.addEventListener("close", resolve, { once: true });
  });
  dialog.close();
  await reopened;
  expect(dialog.open).toBe(true);
  expect(closed).toBe(0);
});
