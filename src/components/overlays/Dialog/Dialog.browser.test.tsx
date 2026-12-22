import { afterEach, expect, test } from "vitest";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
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
  const named = (title: string) =>
    [...document.querySelectorAll<HTMLDialogElement>("dialog.di-dialog")].find(
      (dialog) => dialog.querySelector(".di-dialog-title")?.textContent === title,
    );
  const confirmation = named("Delete it?")!;
  // The close event comes as a task of its own after close().
  const done = new Promise((resolve) => {
    confirmation.addEventListener("close", resolve, { once: true });
  });
  render(false);
  await done;
  expect(closed).toBe(0);
  expect(named("Record")?.open).toBe(true);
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

test("a page rendered on the server hydrates with its dialogs, closed and open", async () => {
  const page = (
    <main>
      <Dialog open={false} title="Closed" onClose={() => {}}>
        <p>Later</p>
      </Dialog>
      <p>Page</p>
      <Dialog open title="Open" onClose={() => {}}>
        <p>Now</p>
      </Dialog>
    </main>
  );
  const host = document.createElement("div");
  // What the server sends: nothing for the closed dialog, the marker of the open one.
  host.innerHTML = '<main><p>Page</p><span hidden=""></span></main>';
  document.body.append(host);
  const errors: unknown[] = [];
  root = hydrateRoot(host, page, { onRecoverableError: (error) => errors.push(error) });
  await expect.poll(() => document.querySelector<HTMLDialogElement>("dialog.di-dialog")?.open).toBe(true);
  expect(errors).toEqual([]);
  expect(host.querySelector("main")!.children).toHaveLength(1);
});

test("a dialog takes the theme, density and language of its place, whatever holds the focus", () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <div data-theme="dark" data-density="compact" lang="de">
        <Dialog open title="Neue Rolle" onClose={() => {}}>
          <p>Inhalt</p>
        </Dialog>
      </div>,
    ),
  );
  const dialog = document.querySelector<HTMLDialogElement>("body > dialog.di-dialog")!;
  expect(dialog.dataset).toMatchObject({ theme: "dark", density: "compact" });
  expect(dialog.lang).toBe("de");
});
