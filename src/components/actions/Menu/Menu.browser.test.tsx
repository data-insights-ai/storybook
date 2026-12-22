import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { useState } from "react";
import "../../../styles/styles.css";
import { Dialog } from "../../overlays/Dialog";
import { Menu, MenuCheckboxItem, MenuItem, MenuSubmenu, MenuSubmenuDetail } from "./Menu";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function openMenuAt(edge: "top" | "bottom") {
  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "16px";
  host.style[edge] = "8px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <Menu
        open
        onOpenChange={() => {}}
        label="Theme"
        align="start"
        trigger={(props) => <button {...props}>Theme</button>}
      >
        <MenuItem onSelect={() => {}}>Auto</MenuItem>
        <MenuItem onSelect={() => {}}>Light</MenuItem>
        <MenuItem onSelect={() => {}}>Dark</MenuItem>
      </Menu>,
    ),
  );
  return {
    trigger: host.querySelector("button")!.getBoundingClientRect(),
    menu: host.querySelector('[role="menu"]')!.getBoundingClientRect(),
  };
}

describe("menu placement", () => {
  test("opens below a trigger with room beneath", () => {
    const { trigger, menu } = openMenuAt("top");
    expect(menu.top).toBeGreaterThanOrEqual(trigger.bottom);
  });

  test("opens above a trigger at the viewport's bottom and stays on screen", () => {
    const { trigger, menu } = openMenuAt("bottom");
    expect(menu.bottom).toBeLessThanOrEqual(trigger.top);
    expect(menu.top).toBeGreaterThanOrEqual(0);
    expect(menu.bottom).toBeLessThanOrEqual(window.innerHeight);
  });
});

// An item is shown when a pointer over its middle reaches it: nothing clips or covers it.
function reachable(item: Element) {
  const at = item.getBoundingClientRect();
  return item.contains(document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2));
}

function openMenuIn(frame: HTMLElement) {
  document.body.append(frame);
  const host = document.createElement("div");
  frame.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <Menu open onOpenChange={() => {}} label="Actions" trigger={(props) => <button {...props}>Actions</button>}>
        <MenuItem onSelect={() => {}}>Rename</MenuItem>
        <MenuItem onSelect={() => {}}>Archive</MenuItem>
        <MenuItem onSelect={() => {}}>Delete</MenuItem>
      </Menu>,
    ),
  );
  return {
    trigger: host.querySelector("button")!.getBoundingClientRect(),
    menu: host.querySelector('[role="menu"]')!.getBoundingClientRect(),
    items: [...host.querySelectorAll('[role="menuitem"]')],
  };
}

describe("menu inside what clips or contains it", () => {
  beforeEach(async () => {
    await page.viewport(1280, 800);
  });

  test("a table's frame, which clips its overflow, does not cut the menu off", () => {
    const frame = document.createElement("div");
    frame.className = "di-table-wrap";
    frame.style.cssText = "margin: 40px; height: 36px; width: 120px";
    const { trigger, menu, items } = openMenuIn(frame);
    expect(menu.top).toBeGreaterThanOrEqual(trigger.bottom);
    expect(items.every(reachable)).toBe(true);
  });

  test("an ancestor that transforms and contains its layout still has the menu at the trigger", () => {
    const frame = document.createElement("div");
    frame.style.cssText =
      "margin: 60px 0 0 300px; width: 200px; container-type: inline-size; transform: translateX(30px); overflow: hidden; height: 30px";
    const { trigger, menu, items } = openMenuIn(frame);
    const box = frame.getBoundingClientRect();
    expect(Math.abs(menu.top - (trigger.bottom + 4))).toBeLessThanOrEqual(5);
    expect(menu.left).toBeGreaterThanOrEqual(box.left);
    expect(menu.right).toBeLessThanOrEqual(box.right);
    expect(items.every(reachable)).toBe(true);
  });
});

describe("menu keys", () => {
  test("a letter jumps to the next item that starts with it, wrapping", async () => {
    openMenuAt("top");
    const item = (name: string) =>
      Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find((el) => el.textContent === name);
    item("Auto")!.focus();
    await userEvent.keyboard("d");
    expect(document.activeElement).toBe(item("Dark"));
    await userEvent.keyboard("l");
    expect(document.activeElement).toBe(item("Light"));
    await userEvent.keyboard("a");
    expect(document.activeElement).toBe(item("Auto"));
  });
});

function Toggled() {
  const [open, setOpen] = useState(false);
  return (
    <Menu open={open} onOpenChange={setOpen} label="Theme" trigger={(props) => <button {...props}>Theme</button>}>
      <MenuItem onSelect={() => setOpen(false)}>Light</MenuItem>
      <MenuSubmenu label="Remind me" backLabel="Back">
        <MenuSubmenuDetail>
          <strong>Off</strong>
        </MenuSubmenuDetail>
        <MenuItem onSelect={() => setOpen(false)}>In 1 hour</MenuItem>
        <MenuItem onSelect={() => setOpen(false)}>Tomorrow</MenuItem>
      </MenuSubmenu>
    </Menu>
  );
}

function renderToggled() {
  const host = document.createElement("div");
  host.style.cssText = "position: fixed; top: 8px; left: 16px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(<Toggled />));
  return page.getByRole("button", { name: "Theme" });
}

describe("menu trigger", () => {
  test("a press on the trigger of an open menu closes it, with the real pointer", async () => {
    await page.viewport(1280, 800);
    const trigger = renderToggled();
    await userEvent.click(trigger);
    await expect.element(page.getByRole("menuitem", { name: "Light" })).toHaveFocus();
    await userEvent.click(trigger);
    await expect.element(page.getByRole("menu", { name: "Theme" })).not.toBeInTheDocument();
    await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger);
    await expect.element(page.getByRole("menu", { name: "Theme" })).toBeVisible();
  });
});

describe("submenu", () => {
  test("its detail, a component, is part of the item's name", async () => {
    await page.viewport(1280, 800);
    await userEvent.click(renderToggled());
    await expect.element(page.getByRole("menuitem", { name: "Remind me Off" })).toBeVisible();
  });

  test("on a phone it drills in, in the menu's place, and the back row returns to its item", async () => {
    await page.viewport(390, 844);
    await userEvent.click(renderToggled());
    const menu = page.getByRole("menu", { name: "Theme" });
    const remind = page.getByRole("menuitem", { name: "Remind me Off" });
    await userEvent.click(remind);
    await expect.element(page.getByRole("menuitem", { name: "In 1 hour" })).toHaveFocus();
    await expect.element(page.getByRole("menuitem", { name: "Light" })).not.toBeInTheDocument();
    const back = page.getByRole("menuitem", { name: "Back, Remind me" });
    await expect.element(back).toBeVisible();
    // In the menu's place, not a box beside it.
    const sub = page.getByRole("menu", { name: "Remind me" }).element().getBoundingClientRect();
    const box = menu.element().getBoundingClientRect();
    expect(sub.left).toBeGreaterThanOrEqual(box.left);
    expect(sub.right).toBeLessThanOrEqual(box.right);
    await userEvent.click(back);
    await expect.element(remind).toHaveFocus();
    await expect.element(page.getByRole("menuitem", { name: "Light" })).toBeVisible();
    await userEvent.keyboard("{ArrowRight}");
    await expect.element(page.getByRole("menuitem", { name: "In 1 hour" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await expect.element(remind).toHaveFocus();
    await expect.element(menu).toBeVisible();
  });
});

describe("submenu in an action sheet", () => {
  test("drills in within the sheet's menu, and Escape returns without closing the sheet", async () => {
    await page.viewport(390, 844);
    const host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    flushSync(() =>
      root!.render(
        <Dialog open placement="bottom" title="Message actions" closeLabel="Close" onClose={() => {}}>
          <div role="menu" aria-label="More actions">
            <MenuItem onSelect={() => {}}>Reply with quote</MenuItem>
            <MenuSubmenu label="Remind me">
              <MenuItem onSelect={() => {}}>In 1 hour</MenuItem>
            </MenuSubmenu>
            <MenuItem onSelect={() => {}}>Copy link</MenuItem>
          </div>
        </Dialog>,
      ),
    );
    const menu = page.getByRole("menu", { name: "More actions" });
    await userEvent.click(page.getByRole("menuitem", { name: "Remind me" }));
    await expect.element(page.getByRole("menuitem", { name: "In 1 hour" })).toHaveFocus();
    await expect.element(page.getByRole("menuitem", { name: "Copy link" })).not.toBeInTheDocument();
    await expect.element(page.getByRole("menuitem", { name: "Reply with quote" })).not.toBeInTheDocument();
    const sub = page.getByRole("menu", { name: "Remind me" }).element().getBoundingClientRect();
    expect(sub.top).toBeGreaterThanOrEqual(menu.element().getBoundingClientRect().top);
    await userEvent.keyboard("{Escape}");
    await expect.element(page.getByRole("menuitem", { name: "Remind me" })).toHaveFocus();
    await expect.element(page.getByRole("dialog", { name: "Message actions" })).toBeVisible();
  });
});

describe("menu choice mark", () => {
  // A finger's row (44px) is taller than the label's line: the mark must still sit on that line.
  function renderChoices() {
    const host = document.createElement("div");
    host.style.setProperty("--di-option-h", "44px");
    document.body.append(host);
    root = createRoot(host);
    flushSync(() =>
      root!.render(
        <Menu open onOpenChange={() => {}} label="Sort" trigger={(props) => <button {...props}>Sort</button>}>
          <MenuItem checked onSelect={() => {}}>
            Alphabetical
          </MenuItem>
          <MenuCheckboxItem checked onCheckedChange={() => {}}>
            Show unread only
          </MenuCheckboxItem>
        </Menu>,
      ),
    );
  }

  function offset(name: string) {
    const item = page.getByRole(name === "Alphabetical" ? "menuitemradio" : "menuitemcheckbox", { name }).element();
    const mark = item.querySelector(".di-menu-choice-mark")!.getBoundingClientRect();
    const label = item.querySelector(".di-menu-label")!.getBoundingClientRect();
    return mark.top + mark.height / 2 - (label.top + label.height / 2);
  }

  test("is centred on a one-line label in a row taller than the line", () => {
    renderChoices();
    expect(Math.abs(offset("Alphabetical"))).toBeLessThanOrEqual(1);
    expect(Math.abs(offset("Show unread only"))).toBeLessThanOrEqual(1);
  });
});

test("a dialog written among a menu's items keeps the menu, and itself, open while it is used", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  function Subject() {
    const [open, setOpen] = useState(true);
    return (
      <Menu open={open} onOpenChange={setOpen} label="Entry" trigger={(props) => <button {...props}>Entry</button>}>
        <MenuItem onSelect={() => {}}>Rename</MenuItem>
        <Dialog open title="Rename" placement="center" onClose={() => {}}>
          <p>What it is called.</p>
          <input aria-label="Name" />
        </Dialog>
      </Menu>
    );
  }
  flushSync(() => root!.render(<Subject />));
  await userEvent.click(page.getByText("What it is called."));
  await userEvent.fill(page.getByRole("textbox", { name: "Name" }), "North weir");
  await userEvent.keyboard("{ArrowDown}");
  expect(document.querySelector("dialog")!.open).toBe(true);
  expect(document.querySelector<HTMLInputElement>("dialog input")!.value).toBe("North weir");
});

describe("submenu keys", () => {
  const remind = () => page.getByRole("menuitem", { name: "Remind me", exact: true });

  function renderSub(items: "enabled" | "disabled", dir?: "rtl") {
    const host = document.createElement("div");
    host.style.cssText = "position: fixed; top: 8px; left: 400px";
    if (dir) host.dir = dir;
    document.body.append(host);
    root = createRoot(host);
    flushSync(() =>
      root!.render(
        <Menu open onOpenChange={() => {}} label="Entry" trigger={(props) => <button {...props}>Entry</button>}>
          <MenuSubmenu label="Remind me">
            <MenuItem disabled={items === "disabled"} onSelect={() => {}}>
              Tomorrow
            </MenuItem>
          </MenuSubmenu>
          <MenuItem onSelect={() => {}}>Delete</MenuItem>
        </Menu>,
      ),
    );
  }

  test("a letter that only the outer menu has stays in the submenu", async () => {
    await page.viewport(1280, 800);
    renderSub("enabled");
    await userEvent.click(remind());
    const tomorrow = page.getByRole("menuitem", { name: "Tomorrow" });
    await expect.element(tomorrow).toHaveFocus();
    await userEvent.keyboard("d");
    await expect.element(tomorrow).toHaveFocus();
  });

  test.each([
    ["at a desk", 1280],
    ["on a phone", 390],
  ])("a submenu with nothing enabled can be left with the keyboard %s", async (_, width) => {
    await page.viewport(width, 800);
    renderSub("disabled");
    await userEvent.click(remind());
    await userEvent.keyboard("{ArrowLeft}");
    await expect.element(remind()).toHaveFocus();
    await expect.element(remind()).toHaveAttribute("aria-expanded", "false");
  });

  test("right to left, the arrows change places", async () => {
    await page.viewport(1280, 800);
    renderSub("enabled", "rtl");
    await expect.element(remind()).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect.element(page.getByRole("menuitem", { name: "Tomorrow" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect.element(remind()).toHaveFocus();
  });

  test("two mapped lists with equal keys keep every item apart", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    const draw = (ids: string[]) =>
      flushSync(() =>
        root!.render(
          <MenuSubmenu label="Move to">
            {ids.map((id) => (
              <MenuItem key={id} onSelect={() => {}}>{`Case ${id}`}</MenuItem>
            ))}
            {ids.map((id) => (
              <MenuItem key={id} onSelect={() => {}}>{`Person ${id}`}</MenuItem>
            ))}
          </MenuSubmenu>,
        ),
      );
    await page.viewport(1280, 800);
    draw(["1", "2"]);
    await userEvent.click(page.getByRole("menuitem", { name: "Move to" }));
    draw(["2", "1"]);
    const names = [...document.querySelectorAll('[role="menu"] .di-menu-label')].map((el) => el.textContent);
    expect(names).toEqual(["Case 2", "Case 1", "Person 2", "Person 1"]);
  });
});
