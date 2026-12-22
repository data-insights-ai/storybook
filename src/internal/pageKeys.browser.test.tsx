import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../styles/styles.css";
import { shortcutTarget, useShortcutKeys } from "./shortcutKeys";
import { useShortcut } from "./useShortcut";

const create = vi.fn();
const own = vi.fn();

function Page({ first = false, children }: { first?: boolean; children?: ReactNode }) {
  useShortcutKeys(true);
  useShortcut("x", own);
  return (
    <>
      {first ? (
        <button type="button" disabled data-di-shortcut="n">
          New key
        </button>
      ) : null}
      <button type="button" data-di-shortcut="n" onClick={create}>
        New case
      </button>
      {children}
    </>
  );
}

let root: Root;

beforeEach(() => {
  create.mockClear();
  own.mockClear();
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  flushSync(() => root.unmount());
  document.body.replaceChildren();
});

test("the page's keys answer from the page", async () => {
  flushSync(() => root.render(<Page />));
  await userEvent.keyboard("nx");
  expect(create).toHaveBeenCalledOnce();
  expect(own).toHaveBeenCalledOnce();
});

test.each([
  ["a menu", { role: "menu" }],
  ["a list of options", { role: "listbox" }],
  ["a flyout", { popover: "manual" as const }],
])("a letter typed in %s stays there", async (_, frame) => {
  flushSync(() =>
    root.render(
      <Page>
        <div {...frame} id="popup">
          <button type="button">Rename</button>
        </div>
      </Page>,
    ),
  );
  const popup = document.querySelector<HTMLElement>("#popup")!;
  if (popup.popover) popup.showPopover();
  popup.querySelector("button")!.focus();
  await userEvent.keyboard("nx");
  expect(create).not.toHaveBeenCalled();
  expect(own).not.toHaveBeenCalled();
});

test("a disabled control leaves its key to the enabled one after it", async () => {
  flushSync(() => root.render(<Page first />));
  expect(shortcutTarget("n")?.textContent).toBe("New case");
  await userEvent.keyboard("n");
  expect(create).toHaveBeenCalledOnce();
});
