import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ComponentProps, ReactNode } from "react";
import { House } from "lucide-react";
import "../../../../styles/styles.css";
import { Dialog } from "../../../overlays/Dialog";
import { Sidebar, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "..";

const key = "di-sidebar-test";
const other = "di-sidebar-test-2";
let root: Root;
let host: HTMLElement;

beforeEach(async () => {
  await page.viewport(1440, 900);
  host = document.createElement("div");
  document.body.append(host);
});

afterEach(() => {
  flushSync(() => root.unmount());
  document.body.replaceChildren();
  for (const name of [key, other]) window.localStorage.removeItem(name);
});

const draw = (node: ReactNode) => flushSync(() => root.render(node));
const state = () => host.querySelector(".di-sb-layout")!.getAttribute("data-state");
const app = (props: Partial<ComponentProps<typeof SidebarProvider>> = {}, more?: ReactNode) => (
  <SidebarProvider {...props}>
    <Sidebar label="Navigation" closeLabel="Close">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton label="Home" href="#">
            <House />
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </Sidebar>
    <SidebarTrigger label="Toggle" />
    {more}
  </SidebarProvider>
);

test("a storage key that arrives or changes reads its choice and writes nothing", () => {
  window.localStorage.setItem(key, "collapsed");
  root = createRoot(host);
  draw(app());
  expect(state()).toBe("expanded");
  draw(app({ storageKey: key }));
  expect(state()).toBe("collapsed");
  expect(window.localStorage.getItem(key)).toBe("collapsed");
  draw(app({ storageKey: other }));
  expect(state()).toBe("expanded");
  expect(window.localStorage.getItem(other)).toBeNull();
});

test("a choice is kept under its key", () => {
  root = createRoot(host);
  draw(app({ storageKey: key }));
  flushSync(() => host.querySelector<HTMLElement>(".di-sb-trigger")!.click());
  expect(state()).toBe("collapsed");
  expect(window.localStorage.getItem(key)).toBe("collapsed");
});

test("a page rendered on the server hydrates, then shows the choice kept in the browser", async () => {
  window.localStorage.setItem(key, "collapsed");
  host.innerHTML = '<div class="di-sb-layout" data-state="expanded"><p>expanded</p></div>';
  const errors: unknown[] = [];
  root = hydrateRoot(
    host,
    <SidebarProvider storageKey={key}>
      <p>expanded</p>
    </SidebarProvider>,
    { onRecoverableError: (error) => errors.push(error) },
  );
  await expect.poll(state).toBe("collapsed");
  expect(errors).toEqual([]);
});

const press = (init: KeyboardEventInit) =>
  flushSync(() =>
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", { ctrlKey: true, bubbles: true, cancelable: true, ...init }),
    ),
  );

test("the shortcut answers in either case, once per press, and leaves Shift to the browser", () => {
  root = createRoot(host);
  draw(app({ shortcut: "B" }));
  press({ key: "b" });
  expect(state()).toBe("collapsed");
  press({ key: "b", repeat: true });
  expect(state()).toBe("collapsed");
  press({ key: "B", shiftKey: true });
  expect(state()).toBe("collapsed");
  press({ key: "B" });
  expect(state()).toBe("expanded");
});

test("the shortcut does nothing behind a modal dialog", async () => {
  root = createRoot(host);
  draw(
    app(
      {},
      <Dialog open title="New case" onClose={() => {}}>
        <p>Later</p>
      </Dialog>,
    ),
  );
  await expect.poll(() => document.querySelector("dialog[open]")).not.toBeNull();
  press({ key: "b" });
  expect(state()).toBe("expanded");
});

test("an item keeps the focus when the sidebar collapses and opens", async () => {
  root = createRoot(host);
  draw(app());
  const item = () => host.querySelector<HTMLElement>(".di-sb-button")!;
  item().focus();
  await userEvent.keyboard("{Control>}b{/Control}");
  expect(state()).toBe("collapsed");
  // The tooltip's chunk replaces the item once more.
  await expect.poll(() => item().hasAttribute("data-base-ui-tooltip-trigger"), { timeout: 5000 }).toBe(true);
  expect(document.activeElement).toBe(item());
  await userEvent.keyboard("{Control>}b{/Control}");
  expect(state()).toBe("expanded");
  expect(document.activeElement).toBe(item());
});

test("on a phone the shortcut closes the drawer it opened, and the trigger takes the focus back", async () => {
  await page.viewport(390, 844);
  root = createRoot(host);
  draw(app());
  const drawer = () => document.querySelector(".di-sb-drawer");
  const trigger = host.querySelector<HTMLElement>(".di-sb-trigger")!;
  // As in Safari, where a click does not focus the button.
  flushSync(() => trigger.click());
  await expect.poll(drawer, { timeout: 5000 }).not.toBeNull();
  await expect.poll(() => drawer()!.contains(document.activeElement)).toBe(true);
  press({ key: "b" });
  await expect.poll(drawer).toBeNull();
  await expect.poll(() => document.activeElement).toBe(trigger);
});
