import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { EllipsisVertical, SlidersHorizontal } from "lucide-react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { Button } from "../Button";
import { Toolbar } from "../Toolbar";
import { DataTable, TableBody, TableCell, TableRow } from "../../tables/DataTable";
import { StatusPill } from "../../status/StatusPill";
import { SearchField } from "../../forms/text/SearchField";
import { Menu, MenuCheckboxItem, MenuDivider, MenuGroup, MenuItem, MenuSubmenu, MenuSubmenuDetail } from "./Menu";
import { onPanel } from "../../../../.storybook/onPanel";

/**
 * A row's or a record's actions, kept out of sight until asked for.
 *
 * - **Use it** for the secondary actions of a table row, a record or a
 *   panel, and for switching between a few exclusive choices such as a
 *   workspace (`MenuGroup` with `checked` items).
 * - **Not** for the one primary action (a `Button`), for places to go
 *   (`Sidebar`, `TabNav`), for picking a value in a form (`Select`), or for
 *   searching across the app (`CommandBar`).
 *
 * Anatomy: the trigger (any control, given the wiring), then the plane with
 * `MenuItem`s, optional `MenuGroup`s with a mono caption, and `MenuDivider`s.
 * Variants: `tone="danger"` for a destructive item (last, after a divider),
 * `inferred` for an item a model proposed, `checked` for one choice of a group.
 * Content: an item is a verb and its object ("Export entry"), sentence case,
 * no full stop. Accessibility: `role="menu"` with roving focus — arrows,
 * Home/End, a letter jumps, Escape closes and returns focus to the trigger;
 * Tab leaves. On a touch screen each item is at least 44px tall.
 */
const meta = {
  title: "Actions/Menu",
  component: Menu,
  tags: ["layer:block", "autodocs"],
  // Room under the trigger, outside the panel, for the open menu.
  decorators: [
    (Story) => (
      <div style={{ paddingBottom: 280 }}>
        <Story />
      </div>
    ),
  ],
  args: {
    open: false,
    label: "Actions for entry 04",
    align: "end",
    onOpenChange: fn(),
    trigger: () => null,
    children: null,
  },
  argTypes: {
    open: { control: "boolean" },
    label: { control: "text" },
    align: { control: "radio", options: ["start", "end"] },
    trigger: { control: false },
    children: { control: false },
  },
  render: function Render(args) {
    const [open, setOpen] = useState(args.open);
    return (
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <Menu
          {...args}
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            args.onOpenChange(next);
          }}
          trigger={(props) => (
            <Button {...props} variant="secondary" iconOnly={true} aria-label="Actions for entry 04">
              <EllipsisVertical aria-hidden />
            </Button>
          )}
        >
          <MenuItem onSelect={() => setOpen(false)}>Open record</MenuItem>
          <MenuItem onSelect={() => setOpen(false)}>Copy manifest</MenuItem>
          <MenuItem onSelect={() => setOpen(false)}>Export entry</MenuItem>
          <MenuDivider />
          <MenuItem onSelect={() => setOpen(false)} inferred={true}>
            Merge with 07
          </MenuItem>
          <MenuDivider />
          <MenuItem onSelect={() => setOpen(false)} tone="danger">
            Revoke source
          </MenuItem>
        </Menu>
      </div>
    );
  },
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {
  decorators: [onPanel("Entry 04")],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("menu")).toBeNull();
  },
};

/** Open, with the arrow-key movement a menu owes its user. */
export const Open: Story = {
  decorators: [onPanel("Entry 04")],
  args: { open: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const items = canvas.getAllByRole("menuitem");
    await expect(items).toHaveLength(5);
    items[0].focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(items[1]).toHaveFocus();
    await userEvent.keyboard("{End}");
    await expect(items[4]).toHaveFocus();
  },
};

/**
 * The trigger owns the state and the menu reports the change back, so
 * this is the story that ends open rather than the one named for it.
 */
export const Opening: Story = {
  decorators: [onPanel("Entry 04")],
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Actions for entry 04" }));
    await expect(args.onOpenChange).toHaveBeenCalledWith(true);
    await waitFor(() => expect(canvas.getByRole("menu", { name: "Actions for entry 04" })).toBeVisible());
  },
};

/** A model proposed one of these, so it wears the ring. */
export const WithInferredItem: Story = {
  decorators: [onPanel("Entry 04")],
  args: { open: true },
};

/** Keyboard entry chooses the correct end, and Escape returns to the trigger. */
export const KeyboardEntry: Story = {
  decorators: [onPanel("Entry 04")],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: "Actions for entry 04" });
    trigger.focus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(canvas.getByRole("menuitem", { name: "Revoke source" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await expect(trigger).toHaveFocus();
    await expect(canvas.queryByRole("menu")).toBeNull();
    await userEvent.keyboard("{ArrowDown}");
    await expect(canvas.getByRole("menuitem", { name: "Open record" })).toHaveFocus();
  },
};

/** Choosing an item closes the menu and hands focus back to the trigger, by pointer or by key. */
export const ChoosingReturnsFocus: Story = {
  decorators: [onPanel("Entry 04")],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: "Actions for entry 04" });
    await userEvent.click(trigger);
    await userEvent.click(canvas.getByRole("menuitem", { name: "Copy manifest" }));
    await expect(canvas.queryByRole("menu")).toBeNull();
    await waitFor(() => expect(trigger).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}");
    await expect(canvas.getByRole("menuitem", { name: "Open record" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.queryByRole("menu")).toBeNull();
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const DismissOutside: Story = {
  decorators: [onPanel("Entry 04")],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Actions for entry 04" }));
    await expect(canvas.getByRole("menuitem", { name: "Open record" })).toHaveFocus();
    await userEvent.click(canvasElement);
    await expect(canvas.queryByRole("menu")).toBeNull();
  },
};

/** Tab leaves the menu and resumes normal page navigation. */
export const TabExit: Story = {
  decorators: [onPanel("Entry 04")],
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    return (
      <Toolbar align="start">
        <Menu
          {...args}
          open={open}
          onOpenChange={setOpen}
          trigger={(props) => <Button {...props}>Entry actions</Button>}
        >
          <MenuItem onSelect={() => setOpen(false)}>Open record</MenuItem>
        </Menu>
        <Button variant="secondary">Next action</Button>
      </Toolbar>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Entry actions" }));
    await userEvent.keyboard("{Tab}");
    await expect(canvas.getByRole("button", { name: "Next action" })).toHaveFocus();
    await expect(canvas.queryByRole("menu")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Entry actions" }));
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    await expect(canvas.getByRole("button", { name: "Entry actions" })).toHaveFocus();
    await expect(canvas.queryByRole("menu")).toBeNull();
  },
};

/**
 * Items that go somewhere are links: each language is an address the browser
 * can open in a new tab, and Space follows it as Enter does.
 */
export const LinkItems: Story = {
  decorators: [onPanel("Language")],
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    return (
      <Menu
        {...args}
        open={open}
        onOpenChange={setOpen}
        label="Language"
        align="start"
        trigger={(props) => <Button {...props}>Language</Button>}
      >
        <MenuItem checked={true} href="#en" onSelect={() => setOpen(false)}>
          English
        </MenuItem>
        <MenuItem checked={false} href="#de" onSelect={() => setOpen(false)}>
          Deutsch
        </MenuItem>
        <MenuItem checked={false} disabled={true} href="#es">
          Español
        </MenuItem>
      </Menu>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Language" }));
    const english = canvas.getByRole("menuitemradio", { name: "English", hidden: true });
    const german = canvas.getByRole("menuitemradio", { name: "Deutsch", hidden: true });
    await expect(english).toHaveFocus();
    await expect(english).toHaveAttribute("href", "#en");
    await expect(german).toHaveAttribute("href", "#de");
    const spanish = canvas.getByRole("menuitemradio", { name: "Español", hidden: true });
    await expect(spanish).not.toHaveAttribute("href");
    await expect(spanish).toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{ArrowDown}");
    await expect(german).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(english).toHaveFocus();
    // Followed for real, the address would navigate the test frame away.
    const followed = fn();
    german.addEventListener("click", (event) => {
      event.preventDefault();
      followed();
    });
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard(" ");
    await expect(followed).toHaveBeenCalledOnce();
    await waitFor(() => expect(canvas.queryByRole("menu", { hidden: true })).toBeNull());
  },
};

/** Choice state belongs to the caller, while groups name each choice set. */
export const GroupedChoices: Story = {
  decorators: [onPanel("Workspace")],
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    const [view, setView] = useState("operations");
    return (
      <div>
        <Menu
          {...args}
          open={open}
          onOpenChange={setOpen}
          label="Choose workspace"
          align="start"
          trigger={(props) => <Button {...props}>Workspace</Button>}
        >
          <MenuGroup label="Example studio">
            <MenuItem checked={view === "operations"} disabled={false} onSelect={() => setView("operations")}>
              Operations
            </MenuItem>
            <MenuItem checked={view === "archive"} disabled={true} onSelect={() => args.onOpenChange(true)}>
              Archive unavailable
            </MenuItem>
            <MenuItem checked={view === "research"} disabled={false} onSelect={() => setView("research")}>
              Research
            </MenuItem>
          </MenuGroup>
          <MenuDivider />
          <MenuItem onSelect={() => setOpen(false)}>Manage workspaces</MenuItem>
        </Menu>
      </div>
    );
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Workspace" }));
    const group = within(canvas.getByRole("group", { name: "Example studio" }));
    const first = group.getByRole("menuitemradio", { name: "Operations" });
    const second = group.getByRole("menuitemradio", { name: "Research" });
    await expect(first).toHaveFocus();
    await expect(first).toHaveAttribute("aria-checked", "true");
    const unavailable = group.getByRole("menuitemradio", { name: "Archive unavailable" });
    await expect(unavailable).toBeDisabled();
    await userEvent.click(unavailable);
    await expect(args.onOpenChange).not.toHaveBeenCalled();
    first.focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(second).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(second).toHaveAttribute("aria-checked", "true");
    await expect(first).toHaveAttribute("aria-checked", "false");
    await userEvent.keyboard("{ArrowDown}");
    await expect(canvas.getByRole("menuitem", { name: "Manage workspaces" })).toHaveFocus();
    await userEvent.keyboard("{Home}");
    await expect(first).toHaveFocus();
    await expect(args.onOpenChange).not.toHaveBeenCalled();
  },
};

function RowMenu() {
  const [open, setOpen] = useState(false);
  return (
    <DataTable caption="One row" indexed={false}>
      <TableBody>
        <TableRow>
          <TableCell>Splunk forwarder</TableCell>
          <TableCell align="end">
            <Menu
              open={open}
              onOpenChange={setOpen}
              label="Actions for Splunk forwarder"
              trigger={(props) => (
                <Button variant="ghost" iconOnly aria-label="Actions" {...props}>
                  <EllipsisVertical />
                </Button>
              )}
            >
              <MenuItem onSelect={() => setOpen(false)}>Replace</MenuItem>
              <MenuItem onSelect={() => setOpen(false)}>Rename</MenuItem>
              <MenuItem tone="danger" onSelect={() => setOpen(false)}>
                Revoke
              </MenuItem>
            </Menu>
          </TableCell>
        </TableRow>
      </TableBody>
    </DataTable>
  );
}

/** A row's menu escapes the table's frame, which clips everything else. */
export const InATable: StoryObj = {
  render: () => <RowMenu />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Actions" }));
    const menu = await canvas.findByRole("menu", { name: "Actions for Splunk forwarder" });
    await expect(getComputedStyle(menu).position).toBe("fixed");
    const frame = canvasElement.querySelector(".di-table-wrap")!.getBoundingClientRect();
    await expect(menu.getBoundingClientRect().bottom).toBeGreaterThan(frame.bottom);
  },
};

/** German labels run longest: an item wraps between words inside the plane, which never runs off a phone. */
export const LongGermanLabels: Story = {
  decorators: [onPanel("Eintrag 04")],
  args: { open: true, label: "Aktionen für Eintrag 04" },
  render: function Render(args) {
    const [open, setOpen] = useState(args.open);
    return (
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <Menu
          {...args}
          open={open}
          onOpenChange={setOpen}
          trigger={(props) => (
            <Button {...props} variant="secondary" iconOnly={true} aria-label="Aktionen für Eintrag 04">
              <EllipsisVertical aria-hidden />
            </Button>
          )}
        >
          <MenuGroup label="Datenquelle">
            <MenuItem onSelect={() => setOpen(false)}>Zu den Einstellungen der Datenquelle wechseln</MenuItem>
            <MenuItem onSelect={() => setOpen(false)}>Manifest in die Zwischenablage kopieren</MenuItem>
          </MenuGroup>
          <MenuDivider />
          <MenuItem tone="danger" onSelect={() => setOpen(false)}>
            Datenquelle widerrufen und alle Sitzungen beenden
          </MenuItem>
        </Menu>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const menu = within(canvasElement).getByRole("menu");
    const box = menu.getBoundingClientRect();
    await expect(box.left).toBeGreaterThanOrEqual(0);
    await expect(box.right).toBeLessThanOrEqual(document.documentElement.clientWidth);
    for (const item of within(menu).getAllByRole("menuitem")) {
      await expect(item.scrollWidth).toBeLessThanOrEqual(item.clientWidth);
    }
  },
};

/** A message's actions: the keys that do the same on the page at each item's end, and a submenu of times. */
function MessageMenu({ initial = false }: { initial?: boolean }) {
  const [open, setOpen] = useState(initial);
  const [ack, setAck] = useState(false);
  const [follow, setFollow] = useState(true);
  return (
    <div style={{ display: "flex", justifyContent: "flex-end" }}>
      <Menu
        open={open}
        onOpenChange={setOpen}
        label="Message actions"
        trigger={(props) => (
          <Button {...props} variant="secondary" iconOnly={true} aria-label="Message actions">
            <EllipsisVertical aria-hidden />
          </Button>
        )}
      >
        <MenuItem shortcut="R" onSelect={() => setOpen(false)}>
          Reply
        </MenuItem>
        <MenuItem shortcut="Shift+F" onSelect={() => setOpen(false)}>
          Forward
        </MenuItem>
        <MenuSubmenu label="Remind me">
          <MenuSubmenuDetail>Off</MenuSubmenuDetail>
          <MenuItem onSelect={() => setOpen(false)}>In 30 minutes</MenuItem>
          <MenuItem onSelect={() => setOpen(false)}>In 1 hour</MenuItem>
          <MenuItem onSelect={() => setOpen(false)}>Tomorrow</MenuItem>
        </MenuSubmenu>
        <MenuSubmenu label="Notify me">
          <MenuSubmenuDetail>
            <StatusPill tone="ok">Mentions</StatusPill>
          </MenuSubmenuDetail>
          <MenuItem checked={false} onSelect={() => setOpen(false)}>
            All messages
          </MenuItem>
          <MenuItem checked={true} onSelect={() => setOpen(false)}>
            Mentions
          </MenuItem>
          <MenuItem checked={false} onSelect={() => setOpen(false)}>
            Nothing
          </MenuItem>
        </MenuSubmenu>
        <MenuDivider />
        <MenuCheckboxItem checked={ack} onCheckedChange={setAck}>
          Request acknowledgement
        </MenuCheckboxItem>
        <MenuCheckboxItem checked={follow} onCheckedChange={setFollow}>
          Follow the thread
        </MenuCheckboxItem>
        <MenuDivider />
        <MenuItem tone="danger" shortcut="Delete" onSelect={() => setOpen(false)}>
          Delete message
        </MenuItem>
      </Menu>
    </div>
  );
}

/**
 * A submenu: ArrowRight or Enter opens it beside its item (drilled in on a phone) with the focus on its first item, ArrowLeft or
 * Escape closes it and returns to the item; Escape again closes the menu. Each item shows its key, and a
 * screen reader hears it through `aria-keyshortcuts`. A submenu's current choice after its label is a
 * `MenuSubmenuDetail`: words, or a component such as a `StatusPill`; it is part of the item's name.
 */
export const SubmenuAndKeys: StoryObj = {
  name: "Submenu and keys",
  decorators: [onPanel("Message")],
  render: () => <MessageMenu />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Message actions" }));
    const menu = within(await canvas.findByRole("menu", { name: "Message actions" }));
    await expect(menu.getByRole("menuitem", { name: "Forward" })).toHaveAttribute("aria-keyshortcuts", "Shift+F");
    const remind = menu.getByRole("menuitem", { name: /Remind me/ });
    await expect(remind).toHaveAttribute("aria-haspopup", "menu");
    remind.focus();
    await userEvent.keyboard("{ArrowRight}");
    const times = await canvas.findByRole("menu", { name: "Remind me" });
    await waitFor(() => expect(within(times).getByRole("menuitem", { name: "In 30 minutes" })).toHaveFocus());
    await expect(remind).toHaveAttribute("aria-expanded", "true");
    // Inside the window; at a desk beside its item, after it or, without room there, before it; on a phone or a
    // touch screen in the menu's place.
    const sub = times.getBoundingClientRect();
    await expect(sub.left).toBeGreaterThanOrEqual(0);
    await expect(sub.right).toBeLessThanOrEqual(document.documentElement.clientWidth);
    if (window.matchMedia("(max-width: 720px), (pointer: coarse)").matches) {
      await expect(remind).not.toBeVisible();
    } else {
      const item = remind.getBoundingClientRect();
      await expect(sub.left >= item.right - 1 || sub.right <= item.left + 1).toBe(true);
    }
    await userEvent.keyboard("{ArrowDown}");
    await expect(within(times).getByRole("menuitem", { name: "In 1 hour" })).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() => expect(remind).toHaveFocus());
    await expect(canvas.queryByRole("menu", { name: "Remind me" })).toBeNull();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(canvas.queryByRole("menu")).toBeNull());
  },
};

/** A setting that is on or off: a checkbox item turns with a click or Space, and the menu stays open. */
export const CheckboxItems: StoryObj = {
  name: "Checkbox items",
  decorators: [onPanel("Message")],
  render: () => <MessageMenu initial />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const ack = await canvas.findByRole("menuitemcheckbox", { name: "Request acknowledgement" });
    await expect(ack).toHaveAttribute("aria-checked", "false");
    await userEvent.click(ack);
    await expect(ack).toHaveAttribute("aria-checked", "true");
    ack.focus();
    await userEvent.keyboard(" ");
    await expect(ack).toHaveAttribute("aria-checked", "false");
    await waitFor(() => expect(canvas.getByRole("menu", { name: "Message actions" })).toBeVisible());
  },
};

/**
 * A menu taller than the room above and below its trigger opens where there is more room, limited to it, and
 * scrolls inside: its last item can still be reached. A scroll frame around the trigger cuts nothing off.
 */
export const FitsTheWindow: StoryObj = {
  name: "Fits the window",
  decorators: [onPanel("Hosts")],
  render: function Render() {
    const [open, setOpen] = useState(false);
    const hosts = Array.from({ length: 40 }, (_, at) => `edge-gw-${String(at + 1).padStart(2, "0")}`);
    return (
      <div style={{ height: 160, overflow: "auto", border: "1px solid var(--di-border)" }}>
        <div style={{ padding: "var(--di-space-16)" }}>
          <Menu
            open={open}
            onOpenChange={setOpen}
            label="Move to host"
            align="start"
            trigger={(props) => (
              <Button {...props} variant="secondary">
                Move to host
              </Button>
            )}
          >
            {hosts.map((host) => (
              <MenuItem key={host} onSelect={() => setOpen(false)}>
                {host}
              </MenuItem>
            ))}
          </Menu>
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Move to host" }));
    const menu = await canvas.findByRole("menu", { name: "Move to host" });
    await waitFor(() => expect(menu.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight));
    await expect(menu.getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
    await expect(menu.scrollHeight).toBeGreaterThan(menu.clientHeight);
    await userEvent.keyboard("{End}");
    const last = within(menu).getByRole("menuitem", { name: "edge-gw-40" });
    await expect(last).toHaveFocus();
    const box = last.getBoundingClientRect();
    await expect(last.contains(document.elementFromPoint(box.left + 8, box.top + box.height / 2))).toBe(true);
    await userEvent.keyboard("{Escape}");
  },
};

/** Opens the message menu and the Remind me submenu from it with a press, as a finger does. */
async function drillIntoRemind(canvasElement: HTMLElement) {
  const canvas = within(canvasElement);
  const menu = await canvas.findByRole("menu", { name: "Message actions" });
  await userEvent.click(within(menu).getByRole("menuitem", { name: /Remind me/ }));
  const times = await canvas.findByRole("menu", { name: "Remind me" });
  return { canvas, menu, times };
}

/**
 * On a phone a submenu drills in, as a phone's own menus do: the menu shows the submenu's items in its place,
 * under a back row with the item's label, easing from its height to the submenu's. The focus is on the first time; the back row,
 * ArrowLeft or Escape return to the item. At a desk it opens beside its item (Submenu and keys).
 */
export const SubmenuOnAPhone: StoryObj = {
  name: "Submenu on a phone",
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone", isRotated: false } },
  decorators: [onPanel("Message")],
  render: () => <MessageMenu initial />,
  play: async ({ canvasElement }) => {
    const { menu, times } = await drillIntoRemind(canvasElement);
    await waitFor(() => expect(within(times).getByRole("menuitem", { name: "In 30 minutes" })).toHaveFocus());
    await expect(within(menu).queryByRole("menuitem", { name: "Reply" })).toBeNull();
    const back = within(times).getByRole("menuitem", { name: "Back, Remind me" });
    await waitFor(() => expect(back).toBeVisible());
    const [sub, box] = [times.getBoundingClientRect(), menu.getBoundingClientRect()];
    await expect(sub.left).toBeGreaterThanOrEqual(box.left);
    await expect(sub.right).toBeLessThanOrEqual(box.right);
    await userEvent.click(back);
    await waitFor(() => expect(within(menu).getByRole("menuitem", { name: /Remind me/ })).toHaveFocus());
    await expect(within(menu).getByRole("menuitem", { name: "Reply" })).toBeVisible();
  },
};

/** The submenu a phone drilled into, open: what the reader sees after a press on Remind me. */
export const SubmenuOnAPhoneOpen: StoryObj = {
  name: "Submenu on a phone, open",
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone", isRotated: false } },
  decorators: [onPanel("Message")],
  render: () => <MessageMenu initial />,
  play: async ({ canvasElement }) => {
    const { times } = await drillIntoRemind(canvasElement);
    await waitFor(() => expect(within(times).getByRole("menuitem", { name: "In 30 minutes" })).toHaveFocus());
  },
};

/** A press on the trigger of an open menu closes it; the press that takes the focus does not reopen it. */
export const TriggerCloses: StoryObj = {
  name: "Trigger closes",
  decorators: [onPanel("Message")],
  render: () => <MessageMenu />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: "Message actions" });
    await userEvent.click(trigger);
    await waitFor(() => expect(canvas.getByRole("menuitem", { name: "Reply" })).toHaveFocus());
    await userEvent.click(trigger);
    await waitFor(() => expect(canvas.queryByRole("menu")).toBeNull());
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toHaveFocus();
  },
};

function SearchWithScopes() {
  const [open, setOpen] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  return (
    <div ref={host} style={{ display: "flex", gap: "var(--di-gap-8)", maxWidth: "28rem" }}>
      <SearchField label="Search the log" shortcut="" />
      <Menu
        open={open}
        onOpenChange={setOpen}
        label="Search in"
        anchor={host}
        trigger={(props) => (
          <Button {...props} variant="secondary" size="field" iconOnly aria-label="Search in">
            <SlidersHorizontal aria-hidden />
          </Button>
        )}
      >
        <MenuItem checked onSelect={() => setOpen(false)}>
          Every gauge
        </MenuItem>
        <MenuItem onSelect={() => setOpen(false)}>Northern district</MenuItem>
      </Menu>
    </div>
  );
}

/**
 * `anchor` names the control the trigger belongs to: the menu opens against
 * the whole search, its end at the search's end, not under the button
 * alone. The button is `size="field"`, as tall as the field beside it.
 */
export const AgainstItsHost: StoryObj = {
  decorators: [onPanel("Gauge log")],
  render: () => <SearchWithScopes />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvasElement.querySelector<HTMLElement>(".di-search")!.getBoundingClientRect();
    const button = canvas.getByRole("button", { name: "Search in" });
    await expect(Math.abs(button.getBoundingClientRect().height - field.height)).toBeLessThan(1);
    await userEvent.click(button);
    const menu = await canvas.findByRole("menu");
    const host = button.parentElement!.parentElement!.getBoundingClientRect();
    await waitFor(() => expect(menu.getBoundingClientRect().top).toBeGreaterThanOrEqual(host.bottom));
    await expect(Math.abs(menu.getBoundingClientRect().right - host.right)).toBeLessThan(2);
  },
};
