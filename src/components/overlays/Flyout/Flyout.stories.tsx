import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bell, Plus } from "lucide-react";
import { useRef, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Button } from "../../actions/Button";
import { AppShellBar, AppShellBarEnd, AppShellBarKeep } from "../../shell/AppShellBar";
import { Flyout, FlyoutFooter, FlyoutItem, FlyoutItems, FlyoutTrigger } from "./Flyout";
import { TextLink } from "../../text/TextLink";
import { TextField } from "../../forms/text/TextField";
import { Stack } from "../../layout/arrange/Stack";
import { Dialog, DialogFooter } from "../Dialog";
import { FactList, Fact } from "../../records/FactList";
import { onPanel } from "../../../../.storybook/onPanel";

const meta = {
  title: "Overlays/Flyout",
  component: Flyout,
  tags: ["layer:block", "autodocs"],
  subcomponents: { FlyoutItems, FlyoutItem, FlyoutFooter, FlyoutTrigger },
} satisfies Meta<typeof Flyout>;

export default meta;

const entries: { title: string; time: string; unread: boolean; detail?: string }[] = [
  { title: "Source North hub stopped collecting", time: "09:12", unread: true, detail: "Production · automatic" },
  { title: "Nora Feld granted Analyst on Operations", time: "08:47", unread: true, detail: "Operations · Alex Admin" },
  { title: "Workspace Lab renamed to Research", time: "Yesterday", unread: false },
  { title: "Export of the March register finished and is ready to download", time: "Mon", unread: false },
];

function Notifications({ routed = false }: { routed?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ minHeight: 460 }}>
      <AppShellBar>
        <AppShellBarEnd moreLabel="More">
          <AppShellBarKeep>
            <Flyout id="latest" title="Notifications" open={open} onOpenChange={setOpen}>
              <FlyoutTrigger>
                <Button
                  variant="ghost"
                  iconOnly
                  aria-label="Notifications"
                  badge={2}
                  badgeUnit="unread"
                  aria-expanded={open}
                  aria-controls="latest"
                  onClick={() => setOpen(!open)}
                >
                  <Bell aria-hidden />
                </Button>
              </FlyoutTrigger>
              <FlyoutItems label="Latest notifications" unreadLabel="unread">
                {entries.map((e) => (
                  <FlyoutItem
                    key={e.title}
                    title={e.title}
                    detail={e.detail}
                    time={e.time}
                    unread={e.unread}
                    // eslint-disable-next-line jsx-a11y/anchor-has-content -- the entry renders into the router's anchor
                    {...(routed ? { render: <a href="#entry" data-router="link" /> } : { href: "#entry" })}
                  />
                ))}
              </FlyoutItems>
              <FlyoutFooter>
                <TextLink href="#all">All notifications</TextLink>
                <Button variant="secondary" size="sm">
                  Mark all read
                </Button>
              </FlyoutFooter>
            </Flyout>
          </AppShellBarKeep>
        </AppShellBarEnd>
      </AppShellBar>
    </div>
  );
}

/**
 * The bell in the topbar opens the latest notifications. An unread entry is
 * a dot and a semibold title, a read one regular; the times line up in
 * their own column. Escape closes the panel and returns focus to the bell.
 */
export const FromTheTopbar: StoryObj = {
  render: () => <Notifications />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bell = canvas.getByRole("button", { name: "Notifications, 2 unread" });
    await userEvent.click(bell);
    const panel = await canvas.findByRole("dialog", { name: "Notifications" });
    await expect(bell).toHaveAttribute("aria-expanded", "true");
    await waitFor(() => expect(panel).toHaveFocus());
    await waitFor(() => expect(getComputedStyle(panel).opacity).toBe("1"));
    await expect(
      within(panel).getByRole("link", { name: /^Source North hub stopped collecting\s*, unread/ }),
    ).toBeVisible();
    await expect(
      within(panel).getByRole("link", { name: /^Workspace Lab renamed to Research\s*Yesterday$/ }),
    ).toBeVisible();
    // The times share one right edge, and the dot column starts at the heading's edge.
    const times = Array.from(panel.querySelectorAll(".di-flyout-item-time")).map((t) =>
      Math.round(t.getBoundingClientRect().right),
    );
    await expect(new Set(times).size).toBe(1);
    const title = panel.querySelector(".di-flyout-title")!;
    const heading = title.getBoundingClientRect().left + parseFloat(getComputedStyle(title).paddingLeft);
    const mark = panel.querySelector(".di-flyout-item-mark")!.getBoundingClientRect().left;
    await expect(Math.round(mark)).toBe(Math.round(heading));
    await userEvent.keyboard("{Escape}");
    await expect(canvas.queryByRole("dialog")).toBeNull();
    await expect(bell).toHaveFocus();
    await userEvent.click(bell);
    const again = await canvas.findByRole("dialog", { name: "Notifications" });
    await waitFor(() => expect(getComputedStyle(again).opacity).toBe("1"));
  },
};

/** A router's link component renders each entry's `<a>`, so opening a record from the panel needs no page load. */
export const WithRouterLinks: StoryObj = {
  render: () => <Notifications routed />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Notifications, 2 unread" }));
    const panel = await canvas.findByRole("dialog", { name: "Notifications" });
    const entry = within(panel).getByRole("link", { name: /^Workspace Lab renamed to Research/ });
    await expect(entry).toHaveAttribute("data-router", "link");
    await expect(entry).toHaveClass("di-flyout-item", "di-row");
  },
};

/** A person's card from a name in a thread: a small flyout, as wide as what it holds. */
function PersonCard() {
  const [open, setOpen] = useState(false);
  const messages = Array.from({ length: 12 }, (_, at) => `Message ${String(at + 1).padStart(2, "0")} in the thread`);
  return (
    <div
      data-frame="thread"
      style={{
        display: "grid",
        alignContent: "start",
        gap: "var(--di-space-8)",
        height: 180,
        overflow: "auto",
        transform: "translateZ(0)",
        // Room for a finger's target on the first line, which the frame would clip.
        padding: "var(--di-space-16) var(--di-space-12) var(--di-focus-ring-reach)",
        margin: "calc(-1 * var(--di-space-16)) calc(-1 * var(--di-space-12)) calc(-1 * var(--di-focus-ring-reach))",
      }}
    >
      <Flyout id="person" title="Nora Feld" size="sm" open={open} onOpenChange={setOpen}>
        <FlyoutTrigger>
          <TextLink aria-expanded={open} aria-controls="person" onClick={() => setOpen(!open)}>
            Nora Feld
          </TextLink>
        </FlyoutTrigger>
        <FactList layout="pairs">
          <Fact label="Role">Analyst</Fact>
          <Fact label="Local time">09:12</Fact>
        </FactList>
      </Flyout>
      {messages.map((message) => (
        <p key={message} style={{ margin: 0 }}>
          {message}
        </p>
      ))}
    </div>
  );
}

/**
 * In a scroll frame that clips and transforms (a thread's messages, a virtual row), the panel opens in the top
 * layer: nothing cuts it off and the rows below do not cover it. `size="sm"` makes it as wide as its card.
 */
export const InAScrollFrame: StoryObj = {
  name: "In a scroll frame",
  decorators: [onPanel("Thread")],
  render: () => <PersonCard />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Nora Feld" }));
    const panel = await canvas.findByRole("dialog", { name: "Nora Feld" });
    await waitFor(() => expect(panel.matches(":popover-open")).toBe(true));
    const box = panel.getBoundingClientRect();
    await expect(box.width).toBeLessThan(440);
    await expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
    // On top of the rows under it, though the frame clips and transforms.
    const middle = { x: box.left + box.width / 2, y: box.bottom - 8 };
    await expect(panel.contains(document.elementFromPoint(middle.x, middle.y))).toBe(true);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(canvas.queryByRole("dialog")).toBeNull());
  },
};

const people = ["Nora Feld", "Jonas Brandt", "Lea Hoffmann"];

/*
 * A panel that holds a field and opens a dialog of the page's own, as a product's composer does. The page passes a
 * new `onOpenChange` on every render, which a keystroke in the field causes.
 */
function People({ marked = false }: { marked?: boolean }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  return (
    <div style={{ minHeight: 460 }}>
      <AppShellBar>
        <AppShellBarEnd moreLabel="More">
          <AppShellBarKeep>
            <Flyout id="people" title="People" open={open} onOpenChange={(next) => setOpen(next)}>
              <FlyoutTrigger>
                <Button variant="secondary" aria-expanded={open} aria-controls="people" onClick={() => setOpen(!open)}>
                  People
                </Button>
              </FlyoutTrigger>
              <Stack gap={8}>
                <TextField
                  id="people-search"
                  label="Find a person"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {people
                  .filter((name) => name.toLowerCase().includes(query.toLowerCase()))
                  .map((name, at) => (
                    <Button
                      key={name}
                      variant="ghost"
                      data-autofocus={marked && at === 1 ? "" : undefined}
                      onClick={() => setRenaming(name)}
                    >
                      Rename {name}
                    </Button>
                  ))}
              </Stack>
            </Flyout>
          </AppShellBarKeep>
        </AppShellBarEnd>
      </AppShellBar>
      <Dialog
        open={renaming !== null}
        onClose={() => setRenaming(null)}
        title={`Rename ${renaming ?? ""}`}
        closeLabel="Close"
        placement="center"
      >
        <TextField id="people-name" label="Name" defaultValue={renaming ?? ""} />
        <DialogFooter>
          <Button variant="secondary" onClick={() => setRenaming(null)}>
            Cancel
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

/**
 * A panel with a field opens on it, and typing keeps the focus there: the page passes a new `onOpenChange` with every
 * keystroke, which moves nothing.
 */
export const OpensOnItsField: StoryObj = {
  render: () => <People />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "People" }));
    const panel = await canvas.findByRole("dialog", { name: "People" });
    const field = within(panel).getByRole("searchbox", { name: "Find a person" });
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.type(field, "no");
    await expect(field).toHaveValue("no");
    await expect(field).toHaveFocus();
    await expect(within(panel).getAllByRole("button", { name: /^Rename/ })).toHaveLength(1);
  },
};

/** An element marked `data-autofocus` takes the focus in place of the first field. */
export const OpensOnAMarkedElement: StoryObj = {
  render: () => <People marked />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "People" }));
    const panel = await canvas.findByRole("dialog", { name: "People" });
    await waitFor(() => expect(within(panel).getByRole("button", { name: "Rename Jonas Brandt" })).toHaveFocus());
  },
};

/** A dialog opened from the panel is the panel's layer: a press in it leaves the panel open beneath. */
export const KeepsOpenUnderItsDialog: StoryObj = {
  render: () => <People />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "People" }));
    const panel = await canvas.findByRole("dialog", { name: "People" });
    await userEvent.click(within(panel).getByRole("button", { name: "Rename Nora Feld" }));
    const dialog = await body.findByRole("dialog", { name: "Rename Nora Feld" });
    await userEvent.click(within(dialog).getByRole("textbox", { name: "Name" }));
    await expect(panel).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(body.queryByRole("dialog", { name: "Rename Nora Feld" })).toBeNull());
    await expect(canvas.getByRole("dialog", { name: "People" })).toBeInTheDocument();
  },
};

function NoteWithAttachments() {
  const [open, setOpen] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  return (
    <div>
      <div ref={host} style={{ display: "flex", alignItems: "flex-end", gap: "var(--di-gap-8)" }}>
        <TextField id="note" label="Note" placeholder="Add a note to the reading" />
        <Flyout id="attach" title="Attach" size="sm" open={open} onOpenChange={setOpen} anchor={host}>
          <FlyoutTrigger>
            <Button
              variant="secondary"
              size="field"
              iconOnly
              aria-label="Attach"
              aria-expanded={open}
              aria-controls="attach"
              onClick={() => setOpen(!open)}
            >
              <Plus aria-hidden />
            </Button>
          </FlyoutTrigger>
          <FactList layout="pairs">
            <Fact label="Photo">From the gauge</Fact>
            <Fact label="File">Up to 20 MB</Fact>
          </FactList>
        </Flyout>
      </div>
    </div>
  );
}

/**
 * `anchor`: the panel opens against the control its trigger belongs to,
 * clear of the whole of it, its end at that control's end.
 */
export const AgainstItsHost: StoryObj = {
  decorators: [
    onPanel("Reading R-1042"),
    (Story) => (
      <div style={{ paddingTop: 200 }}>
        <Story />
      </div>
    ),
  ],
  render: () => <NoteWithAttachments />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const attach = canvas.getByRole("button", { name: "Attach" });
    const host = attach.closest(".di-flyout-anchor")!.parentElement!.getBoundingClientRect();
    await userEvent.click(attach);
    const panel = await canvas.findByRole("dialog", { name: "Attach" });
    await waitFor(() => {
      const at = panel.getBoundingClientRect();
      return expect(at.top >= host.bottom || at.bottom <= host.top).toBe(true);
    });
    await expect(Math.abs(panel.getBoundingClientRect().right - host.right)).toBeLessThan(2);
  },
};

function NoteWithAddFirst() {
  const [open, setOpen] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  return (
    <div ref={host} style={{ display: "flex", alignItems: "flex-end", gap: "var(--di-gap-8)" }}>
      <Flyout id="add" title="Add" size="sm" open={open} onOpenChange={setOpen} anchor={host} align="start">
        <FlyoutTrigger>
          <Button
            variant="secondary"
            size="field"
            iconOnly
            aria-label="Add"
            aria-expanded={open}
            aria-controls="add"
            onClick={() => setOpen(!open)}
          >
            <Plus aria-hidden />
          </Button>
        </FlyoutTrigger>
        <FactList layout="pairs">
          <Fact label="Photo">From the gauge</Fact>
          <Fact label="File">Up to 20 MB</Fact>
        </FactList>
      </Flyout>
      <TextField id="note-start" label="Note" placeholder="Add a note to the reading" />
    </div>
  );
}

/** `align="start"` with `anchor`: a trigger at the start of its control opens the panel on that control's start edge. */
export const AlignedToItsHostStart: StoryObj = {
  decorators: [
    onPanel("Reading R-1042"),
    (Story) => (
      <div style={{ paddingTop: 200 }}>
        <Story />
      </div>
    ),
  ],
  render: () => <NoteWithAddFirst />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const add = canvas.getByRole("button", { name: "Add" });
    const host = add.closest(".di-flyout-anchor")!.parentElement!.getBoundingClientRect();
    await userEvent.click(add);
    const panel = await canvas.findByRole("dialog", { name: "Add" });
    await waitFor(() => expect(Math.abs(panel.getBoundingClientRect().left - host.left)).toBeLessThan(2));
  },
};
