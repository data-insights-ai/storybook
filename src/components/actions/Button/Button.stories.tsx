import type { Meta, StoryObj } from "@storybook/react-vite";
import { Bell, Check, ChevronDown, Plus, Trash } from "lucide-react";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AppShellBar, AppShellBarEnd, AppShellBarKeep } from "../../shell/AppShellBar";
import { TextField } from "../../forms/text/TextField";
import { Page } from "../../layout/page/Page";
import { Panel, PanelActions, PanelFooter } from "../../layout/page/Panel";
import { Button } from "./Button";
import { Pressable } from "./Pressable";
import { Figure } from "../../figures/Figure";
import { SearchField } from "../../forms/text/SearchField";
import { Menu, MenuItem } from "../Menu";
import { Icon } from "../../text/Icon";
import { onPanel } from "../../../../.storybook/onPanel";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--di-gap-8)" } as const;

const meta = {
  title: "Actions/Button",
  component: Button,
  tags: ["layer:primitive", "autodocs"],
  args: {
    children: "Add entry",
    variant: "primary",
    size: "md",
    type: "button",
    iconOnly: false,
    loading: false,
    wrap: false,
    disabled: false,
    onClick: fn(),
  },
  argTypes: {
    children: { control: "text" },
    variant: {
      control: "radio",
      options: ["primary", "secondary", "ghost", "link", "danger", "seal", "inferred"],
    },
    size: { control: "radio", options: ["sm", "md", "lg", "field"] },
    type: { control: "radio", options: ["button", "submit", "reset"] },
    iconOnly: { control: "boolean" },
    loading: { control: "boolean" },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Navy fill. The one control on the sheet that commits. */
export const Primary: Story = {
  decorators: [onPanel("Watchlist")],
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Add entry" }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const Secondary: Story = {
  decorators: [onPanel("Sources")],
  args: { variant: "secondary", children: "Filter" },
};

/**
 * A quiet button among other controls: Cancel beside the action the panel
 * exists for, at the end of its footer. No frame and no underline (an
 * underline says link); a ground on hover. The pair sits on the panel's
 * inset, the requested action last.
 */
export const Ghost: Story = {
  args: { variant: "ghost", children: "Cancel" },
  render: (args) => (
    <Page width="form">
      <Panel title="Workspace name" heading={2}>
        <TextField id="ghost-name" label="Name" defaultValue="Northwind security" />
        <PanelFooter>Members see the new name at their next sign-in.</PanelFooter>
        <PanelActions>
          <Button {...args} />
          <Button variant="primary">Save changes</Button>
        </PanelActions>
      </Panel>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const ghost = canvas.getByRole("button", { name: "Cancel" });
    await expect(getComputedStyle(ghost).textDecorationLine).toBe("none");
    const save = canvas.getByRole("button", { name: "Save changes" }).getBoundingClientRect();
    const panel = canvasElement.querySelector(".di-panel")!.getBoundingClientRect();
    const field = canvas.getByLabelText("Name").getBoundingClientRect();
    await expect(ghost.getBoundingClientRect().right).toBeLessThan(save.left);
    await expect(Math.abs(save.right - field.right)).toBeLessThanOrEqual(1);
    await expect(panel.right).toBeLessThanOrEqual(canvasElement.ownerDocument.documentElement.clientWidth);
  },
};

/**
 * Drawn as a `TextLink`: an action that reads as a word, beside a field or
 * in a sentence. It takes the size of its line; no size, icon-only, badge,
 * key cap or spinner.
 */
export const LinkLook: Story = {
  decorators: [onPanel("Verify your email")],
  args: { variant: "link", children: "Send it again" },
  render: (args) => (
    <div style={{ display: "grid", gap: "var(--di-gap-8)", maxWidth: 360 }}>
      <TextField id="code" label="Verification code" hint="Six digits, sent to m****@data-insights.ai" />
      <p style={{ margin: 0, fontSize: "var(--di-font-size-300)", color: "var(--di-text-muted)" }}>
        No code yet? <Button {...args} />
      </p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("button", { name: "Send it again" });
    await expect(link).toHaveClass("di-textlink");
    await expect(getComputedStyle(link).textDecorationLine).toBe("underline");
  },
};

/** The same in German, where the sentence wraps and the link wraps with it. */
export const LinkLookGerman: Story = {
  decorators: [onPanel("E-Mail-Adresse bestätigen")],
  args: { variant: "link", children: "Code erneut senden" },
  render: (args) => (
    <div style={{ display: "grid", gap: "var(--di-gap-8)", maxWidth: 300 }}>
      <TextField id="code-de" label="Bestätigungscode" hint="Sechs Ziffern, gesendet an m****@data-insights.ai" />
      <p style={{ margin: 0, fontSize: "var(--di-font-size-300)", color: "var(--di-text-muted)" }}>
        Noch kein Code angekommen? <Button {...args} />
      </p>
    </div>
  ),
};

/**
 * A count after the icon: unread notifications in the app bar. The button
 * widens for the count, so "99+" covers neither the bell nor a neighbour.
 * The name says the drawn count with `badgeUnit` after it, "99+ unread"
 * too, so the name holds what is seen (WCAG 2.5.3).
 */
export const WithBadge: Story = {
  args: { children: "" },
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: "grid", gap: "var(--di-gap-16)" }}>
      {[{ count: 0 }, { count: 3 }, { count: 128 }].map(({ count }) => (
        <AppShellBar key={count}>
          <span>Signals</span>
          <AppShellBarEnd moreLabel="More">
            <AppShellBarKeep>
              <Button variant="ghost" iconOnly aria-label="Notifications" badge={count} badgeUnit="unread">
                <Bell aria-hidden />
              </Button>
            </AppShellBarKeep>
          </AppShellBarEnd>
        </AppShellBar>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Notifications" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Notifications, 3 unread" })).toHaveTextContent("3");
    const many = canvas.getByRole("button", { name: "Notifications, 99+ unread" });
    await expect(many).toHaveTextContent("99+");
    const icon = many.querySelector("svg")!.getBoundingClientRect();
    const badge = many.querySelector(".di-badge")!.getBoundingClientRect();
    const frame = many.getBoundingClientRect();
    await expect(badge.left).toBeGreaterThanOrEqual(icon.right);
    await expect(badge.right).toBeLessThanOrEqual(frame.right);
    await expect(badge.top).toBeGreaterThanOrEqual(frame.top);
  },
};

/** German labels, as long as they come: the count and the name stay on one line. */
export const WithBadgeGerman: Story = {
  args: { children: "" },
  parameters: { controls: { disable: true } },
  render: () => (
    <AppShellBar>
      <span>Benachrichtigungseinstellungen</span>
      <AppShellBarEnd moreLabel="Weitere">
        <AppShellBarKeep>
          <Button variant="ghost" iconOnly aria-label="Benachrichtigungen" badge={12} badgeUnit="ungelesen">
            <Bell aria-hidden />
          </Button>
        </AppShellBarKeep>
      </AppShellBarEnd>
    </AppShellBar>
  ),
};

/** Reads as an ordinary control until hover. A red fill invites the press. */
export const Danger: Story = {
  decorators: [onPanel("API key")],
  args: { variant: "danger", children: "Revoke key" },
};

/** A brand moment: sign-in, onboarding, a licence or a certificate. Never in an operational view. */
export const Seal: Story = {
  decorators: [onPanel("Register entry")],
  args: { variant: "seal", children: "Seal entry" },
};

/** Acts on a model's proposal, so it carries the ring's edge. */
export const Inferred: Story = {
  decorators: [onPanel("Suggested owner")],
  args: { variant: "inferred", children: "Accept suggestion" },
};

/** A row or a toolbar of small controls. */
export const Small: Story = {
  decorators: [onPanel("Audit log")],
  args: { size: "sm", variant: "secondary", children: "Export" },
};

/** A sign-in or a brand page. */
export const Large: Story = {
  decorators: [onPanel("Welcome back")],
  args: { size: "lg", children: "Sign in" },
};

/** `field`: as tall as the field it stands in or beside, on a touch screen the 44px target itself. */
export const FieldHeight: Story = {
  decorators: [onPanel("Gauge log")],
  args: { size: "field", variant: "secondary", children: "Search" },
  render: (args) => (
    <div style={row}>
      <SearchField label="Search the log" shortcut="" />
      <Button {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const field = canvasElement.querySelector<HTMLElement>(".di-search")!.getBoundingClientRect();
    const button = within(canvasElement).getByRole("button", { name: "Search" }).getBoundingClientRect();
    await expect(Math.abs(button.height - field.height)).toBeLessThan(1);
  },
};

export const WithIcon: Story = {
  decorators: [onPanel("Watchlist")],
  args: { children: "Add entry" },
  render: ({ children, ...args }) => (
    <Button {...args}>
      <Plus aria-hidden />
      {children}
    </Button>
  ),
};

/** Icon only, so the name has to be spelled out for a screen reader. */
export const IconOnly: Story = {
  decorators: [onPanel("Entry")],
  args: { iconOnly: true, variant: "secondary", children: "" },
  render: (args) => (
    <Button {...args} aria-label="Remove entry">
      <Trash aria-hidden />
    </Button>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Remove entry" })).toBeVisible();
  },
};

/**
 * Busy and unpressable. `aria-busy` says so without a second label; it
 * stays focusable, so the person who pressed it keeps their place.
 */
export const Loading: Story = {
  decorators: [onPanel("Register entry")],
  args: {
    loading: true,
    children: "Sealing",
    onKeyDown: fn(),
    onPointerDown: fn(),
    onMouseDown: fn(),
    onDoubleClick: fn(),
    onTouchStart: fn(),
    onTouchEnd: fn(),
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Sealing" });
    await expect(button).toHaveAttribute("aria-busy", "true");
    await expect(button).toHaveAttribute("aria-disabled", "true");
    await expect(button).not.toHaveAttribute("disabled");
    await userEvent.click(button);
    await userEvent.dblClick(button);
    button.dispatchEvent(new TouchEvent("touchstart", { bubbles: true }));
    button.dispatchEvent(new TouchEvent("touchend", { bubbles: true }));
    await userEvent.keyboard("{Enter} ");
    await expect(args.onClick).not.toHaveBeenCalled();
    await expect(args.onKeyDown).not.toHaveBeenCalled();
    await expect(args.onPointerDown).not.toHaveBeenCalled();
    await expect(args.onMouseDown).not.toHaveBeenCalled();
    await expect(args.onDoubleClick).not.toHaveBeenCalled();
    await expect(args.onTouchStart).not.toHaveBeenCalled();
    await expect(args.onTouchEnd).not.toHaveBeenCalled();
    await expect(button).toHaveFocus();
  },
};

function SubmitWhileBusy({ onSubmit }: { onSubmit: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
        setBusy(true);
      }}
      style={{ display: "grid", gap: "var(--di-gap-8)", maxWidth: 360 }}
    >
      <TextField id="entry-name" label="Entry name" defaultValue="Night shift handover" />
      <Button type="submit" loading={busy}>
        {busy ? "Saving" : "Save"}
      </Button>
    </form>
  );
}

/**
 * A form's submit button turns busy where it was pressed: the focus stays on
 * it, and neither a second press nor Enter in a field submits again.
 */
export const LoadingKeepsFocus: Story = {
  decorators: [onPanel("Register entry")],
  render: () => <SubmitWhileBusy onSubmit={submitted} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    submitted.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    const busy = await canvas.findByRole("button", { name: "Saving" });
    await expect(busy).toHaveFocus();
    await userEvent.click(busy);
    await userEvent.type(canvas.getByLabelText("Entry name"), "{Enter}");
    await expect(submitted).toHaveBeenCalledTimes(1);
  },
};

const submitted = fn();

export const Disabled: Story = {
  decorators: [onPanel("Licence")],
  args: { disabled: true, children: "Unavailable" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Unavailable" })).toBeDisabled();
  },
};

const pressed = fn();

/**
 * `aria-disabled` keeps a waiting button in the tab order, as Send in an
 * empty composer: Tab reaches it and a screen reader hears it unavailable,
 * while a click, Enter and Space do nothing. It looks as `disabled` does.
 */
export const FocusableDisabled: Story = {
  decorators: [onPanel("Composer")],
  args: { "aria-disabled": true, children: "Send", onClick: pressed },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    pressed.mockClear();
    const send = canvas.getByRole("button", { name: "Send" });
    await expect(send).toHaveAttribute("aria-disabled", "true");
    await expect(send).toBeEnabled();
    await userEvent.tab();
    await expect(send).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    await userEvent.click(send);
    await expect(pressed).not.toHaveBeenCalled();
  },
};

/**
 * A shortcut shows its key beside the label. Screen readers hear it through
 * `aria-keyshortcuts`, so the key never becomes part of the button's name.
 */
export const Shortcut: Story = {
  decorators: [onPanel("Watchlist")],
  args: { shortcut: "n", children: "New entry" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "New entry" });
    await expect(button).toHaveAttribute("aria-keyshortcuts", "n");
    await expect(button).toHaveTextContent("New entryN");
  },
};

/**
 * An `href` makes it an `<a>`: same control, and the browser's own
 * navigation — open in a new tab, copy the address, a real status bar.
 */
export const Navigates: Story = {
  decorators: [onPanel("Entry 0148")],
  args: { children: "Open record" },
  parameters: { controls: { disable: true } },
  render: ({ children }) => (
    <Button href="#/register/0148" variant="secondary">
      {children}
    </Button>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole("link", { name: "Open record" });
    await expect(link).toHaveAttribute("href", "#/register/0148");
  },
};

/** A blocked link drops its `href`, so there is nothing left to follow. */
export const NavigatesBlocked: Story = {
  decorators: [onPanel("Entry 0148")],
  args: { children: "Unavailable" },
  parameters: { controls: { disable: true } },
  render: ({ children }) => (
    <Button href="#/register/0148" variant="secondary" disabled={true}>
      {children}
    </Button>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByText("Unavailable");
    await expect(link).toHaveAttribute("aria-disabled", "true");
    await expect(link).not.toHaveAttribute("href");
  },
};

/**
 * A router's link component goes in `render`: it renders the `<a>` and
 * navigates without a page load; the button supplies its look, its name,
 * its key and its focus ring.
 */
export const WithRouterLink: Story = {
  decorators: [onPanel("Entry 0148")],
  args: { children: "Open record" },
  parameters: { controls: { disable: true } },
  render: ({ children }) => (
    // eslint-disable-next-line jsx-a11y/anchor-has-content -- Button renders its label into the router's anchor
    <Button render={<a href="#/register/0148" data-router="link" />} variant="secondary" shortcut="o">
      {children}
    </Button>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole("link", { name: "Open record" });
    await expect(link).toHaveAttribute("data-router", "link");
    await expect(link).toHaveAttribute("href", "#/register/0148");
    await expect(link).toHaveClass("di-btn", "di-btn-secondary");
    await expect(link).toHaveAttribute("aria-keyshortcuts", "o");
    link.focus();
    await expect(getComputedStyle(link).outlineStyle).toBe("solid");
  },
};

/** Blocked, a routed link is a link with no address, as with `href`: the router's link is not rendered. */
export const WithRouterLinkBlocked: Story = {
  decorators: [onPanel("Entry 0148")],
  args: { children: "Opening" },
  parameters: { controls: { disable: true } },
  render: ({ children }) => (
    // eslint-disable-next-line jsx-a11y/anchor-has-content -- Button renders its label into the router's anchor
    <Button render={<a href="#/register/0148" data-router="link" />} variant="secondary" loading={true}>
      {children}
    </Button>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole("link", { name: "Opening" });
    await expect(link).toHaveAttribute("aria-disabled", "true");
    await expect(link).toHaveAttribute("aria-busy", "true");
    await expect(link).not.toHaveAttribute("href");
    await expect(link).not.toHaveAttribute("data-router");
  },
};

/** Every variant at once, for a pass over the whole set. */
export const AllVariants: Story = {
  decorators: [onPanel("Every variant")],
  args: { children: "" },
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={row}>
      <Button variant="primary">
        <Check aria-hidden />
        Commit
      </Button>
      <Button variant="secondary">Filter</Button>
      <Button variant="ghost">Refresh</Button>
      <Button variant="link">Show details</Button>
      <Button variant="danger">Revoke key</Button>
      <Button variant="seal">Seal entry</Button>
      <Button variant="inferred">Accept suggestion</Button>
      <Button variant="primary" loading={true}>
        Sealing
      </Button>
      <Button variant="secondary" disabled={true}>
        Unavailable
      </Button>
      <Button variant="danger" disabled={true}>
        Delete organization
      </Button>
    </div>
  ),
};

/**
 * After dark the fill turns paper-white: navy has nothing left to act against.
 *
 * The panel sits in a `data-theme="dark"` region rather than the whole canvas,
 * so the night sheet can be shown beside daylight — and so this story is a
 * render rather than a toolbar state.
 */
export const NightSheet: Story = {
  args: { children: "" },
  parameters: { controls: { disable: true } },
  render: () => (
    <div data-theme="dark">
      <Panel title="After dark" heading={2}>
        <div style={row}>
          <Button variant="primary">
            <Check aria-hidden />
            Commit
          </Button>
          <Button variant="secondary">Filter</Button>
          <Button variant="ghost">Refresh</Button>
          <Button variant="link">Show details</Button>
          <Button variant="danger">Revoke key</Button>
          <Button variant="seal">Seal entry</Button>
          <Button variant="inferred">Accept suggestion</Button>
          <Button variant="secondary" disabled={true}>
            Unavailable
          </Button>
        </div>
      </Panel>
    </div>
  ),
};

/**
 * `Pressable`: a press with no face of its own, round a face composed from
 * the library. The whole card opens the reading; only the focus ring is the
 * press's own.
 */
export const PressableCard: StoryObj = {
  render: () => (
    <div style={{ maxWidth: "20rem" }}>
      <Pressable href="#reading-r-1042">
        <Panel title="North weir">
          <Figure label="Level" value="1.84 m" />
        </Panel>
      </Pressable>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = canvas.getByRole("link", { name: /North weir/ });
    await expect(getComputedStyle(card).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    await expect(getComputedStyle(card).textDecorationLine).toBe("none");
    await userEvent.tab();
    await expect(card).toHaveFocus();
    await expect(getComputedStyle(card).outlineStyle).toBe("solid");
  },
};

/**
 * A label that names a record is as long as the record's name. With `wrap`
 * it runs onto more lines, inside a word where it must, and the button stays
 * in its card.
 */
export const LongLabel: Story = {
  args: {
    wrap: true,
    variant: "secondary",
    children: "New key for northern-district-gauge-collector-replication-service-account",
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: "18rem" }}>
        <Panel title="Keys">
          <Story />
        </Panel>
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button");
    const card = canvasElement.querySelector(".di-panel-content")!.getBoundingClientRect();
    await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(card.right + 1);
    await expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
    await expect(button.getBoundingClientRect().height).toBeGreaterThan(40);
  },
};

function TitleMenu() {
  const [open, setOpen] = useState(false);
  return (
    <Menu
      open={open}
      onOpenChange={setOpen}
      label="Gauge log"
      align="start"
      trigger={(props) => (
        <Pressable {...props} layout="inline">
          <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--di-gap-4)" }}>
            Gauge log
            <Icon size={16}>
              <ChevronDown aria-hidden />
            </Icon>
          </span>
        </Pressable>
      )}
    >
      <MenuItem onSelect={() => setOpen(false)}>Rename</MenuItem>
      <MenuItem onSelect={() => setOpen(false)}>Mute</MenuItem>
    </Menu>
  );
}

/** `Pressable layout="inline"` as a `Menu`'s trigger: a title that opens its menu, in the line it stands in. */
export const PressableTitle: StoryObj = {
  decorators: [
    onPanel("Gauge log"),
    (Story) => (
      <div style={{ paddingBottom: 160 }}>
        <Story />
      </div>
    ),
  ],
  render: () => <TitleMenu />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByRole("button", { name: "Gauge log" });
    await expect(title).toHaveAttribute("type", "button");
    await userEvent.click(title);
    const menu = await canvas.findByRole("menu", { name: "Gauge log" });
    await waitFor(() => expect(menu).toBeVisible());
    await expect(title).toHaveAttribute("aria-expanded", "true");
  },
};
