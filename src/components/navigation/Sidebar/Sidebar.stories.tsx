import { useState, type AnchorHTMLAttributes, type MouseEvent } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import {
  Archive,
  Bell,
  BuildingComplex,
  Ellipsis,
  FileSearch,
  Gauge,
  Plus,
  RefreshCw,
  Settings,
  ShieldExclamationPoint,
  UserRound,
} from "lucide-react";
import { AppShellBar, AppShellBarEnd } from "../../shell/AppShellBar";
import { AppShellContent } from "../../shell/AppShellContent";
import { Button } from "../../actions/Button";
import { StatusPill } from "../../status/StatusPill";
import { Breadcrumb } from "../Breadcrumb";
import { PageHeader, PageHeaderTitle } from "../../layout/page/PageHeader";
import { Menu, MenuGroup, MenuItem } from "../../actions/Menu";
import { Dialog } from "../../overlays/Dialog";
import { Flyout, FlyoutItem, FlyoutItems, FlyoutTrigger } from "../../overlays/Flyout";
import { Sidebar } from "./Sidebar";
import { SidebarBrand } from "./frame/SidebarBrand";
import { SidebarInset } from "./frame/SidebarInset";
import { SidebarMenu, SidebarMenuAction, SidebarMenuItem } from "./menu/SidebarMenu";
import { SidebarMenuButton } from "./menu/SidebarMenuButton";
import { SidebarProvider } from "./state/SidebarProvider";
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupLabel,
  SidebarHeader,
} from "./menu/SidebarSections";
import { SidebarTrigger } from "./frame/SidebarTrigger";

type SampleProps = {
  label: string;
  closeLabel: string;
  defaultExpanded?: boolean;
  storageKey?: string;
  words?: Words;
};

/* What the shell says, in the two languages the bar has to hold on one row. */
const english = {
  workspace: "Example studio",
  monitor: "Monitor",
  records: "Records",
  toggle: "Toggle navigation",
  more: "More",
  demo: "Demo data off",
  refresh: "Refresh",
  sealed: "Admin sealed",
  lede: "Press Ctrl+B or Cmd+B to collapse the navigation to its icon rail.",
  names: {} as Record<string, string>,
};
type Words = typeof english;

const german: Words = {
  workspace: "Beispielstudio für Sicherheitsanalysen",
  monitor: "Überwachung",
  records: "Aufzeichnungen",
  toggle: "Navigation ein- oder ausblenden",
  more: "Weitere",
  demo: "Demodaten ausgeschaltet",
  refresh: "Aktualisieren",
  sealed: "Verwaltung versiegelt",
  lede: "Strg+B oder Cmd+B blendet die Navigation zur Symbolleiste ein.",
  names: {
    overview: "Übersicht",
    findings: "Erkenntnisse und Befunde",
    sources: "Datenquellen",
    alerts: "Benachrichtigungen",
    archive: "Archiv",
    settings: "Einstellungen",
  },
};

const sections = [
  { id: "overview", label: "Overview", icon: <Gauge /> },
  { id: "findings", label: "Findings", icon: <ShieldExclamationPoint />, badge: "12", badgeTone: "alert" as const },
  { id: "sources", label: "Sources", icon: <FileSearch /> },
];

const records = [
  { id: "alerts", label: "Alerts", icon: <Bell />, badge: "3" },
  { id: "archive", label: "Archive", icon: <Archive /> },
  { id: "settings", label: "Settings", icon: <Settings /> },
];

// Stands in for a client-side router's Link: it navigates without a page load.
function RouterLink({
  to,
  onNavigate,
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; onNavigate: (to: string) => void }) {
  return (
    <a
      {...rest}
      href={`#/${to}`}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        rest.onClick?.(event);
        event.preventDefault();
        onNavigate(to);
      }}
    >
      {children}
    </a>
  );
}

function SampleSidebar({ label, closeLabel, defaultExpanded = true, storageKey, words = english }: SampleProps) {
  const [active, setActive] = useState("findings");
  const name = (item: { id: string; label: string }) => words.names[item.id] ?? item.label;
  const current = name([...sections, ...records].find((item) => item.id === active)!);

  return (
    <SidebarProvider defaultExpanded={defaultExpanded} storageKey={storageKey} skipLabel="Skip to content">
      <Sidebar label={label} closeLabel={closeLabel}>
        <SidebarHeader>
          <SidebarBrand />
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton label={words.workspace} href="#/workspace">
                <BuildingComplex />
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>{words.monitor}</SidebarGroupLabel>
            <SidebarMenu>
              {sections.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    label={name(item)}
                    badge={item.badge}
                    badgeTone={item.badgeTone}
                    active={item.id === active}
                    render={<RouterLink to={item.id} onNavigate={setActive} />}
                  >
                    {item.icon}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>{words.records}</SidebarGroupLabel>
            <SidebarMenu>
              {records.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    label={name(item)}
                    badge={item.badge}
                    active={item.id === active}
                    render={<RouterLink to={item.id} onNavigate={setActive} />}
                  >
                    {item.icon}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton label="Nora Feld">
                <UserRound />
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <AppShellBar>
          <SidebarTrigger label={words.toggle} />
          <Breadcrumb
            label="Breadcrumb"
            items={[{ label: words.workspace, href: "#/workspace" }, { label: current }]}
          />
          <AppShellBarEnd moreLabel={words.more}>
            <StatusPill tone="neutral">{words.demo}</StatusPill>
            <StatusPill tone="recorded">{words.sealed}</StatusPill>
            <Button variant="ghost" size="sm">
              <RefreshCw aria-hidden />
              {words.refresh}
            </Button>
          </AppShellBarEnd>
        </AppShellBar>
        <AppShellContent>
          <PageHeader eyebrow="Record" lede={words.lede}>
            <PageHeaderTitle>{current}</PageHeaderTitle>
          </PageHeader>
        </AppShellContent>
      </SidebarInset>
    </SidebarProvider>
  );
}

const meta = {
  title: "Navigation/Sidebar",
  tags: ["layer:pattern", "autodocs"],
  component: Sidebar,
  parameters: { layout: "fullscreen", docs: { story: { inline: false, height: "560px" } } },
  args: { label: "Sections", closeLabel: "Close navigation", children: null },
  argTypes: {
    label: { control: "text" },
    closeLabel: { control: "text" },
    children: { control: false },
  },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The mark inside the lockup file: 133.2 of its 180 units tall, from unit 26.9. */
function markIn(logo: HTMLElement) {
  const box = logo.getBoundingClientRect();
  const height = (box.height * 133.2) / 180;
  return { height, middle: box.top + (box.height * 26.9) / 180 + height / 2 };
}

const settled = (el: Element) =>
  Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => undefined)));

export const Default: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  render: (args) => <SampleSidebar label={args.label} closeLabel={args.closeLabel} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Sections" });
    await expect(within(nav).getByRole("link", { name: /Findings/ })).toHaveAttribute("aria-current", "page");
    await expect(canvas.getAllByRole("main")).toHaveLength(1);
    await userEvent.tab();
    const skip = canvas.getByRole("link", { name: "Skip to content" });
    await expect(skip).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByRole("main")).toHaveFocus();

    const logo = canvas.getByRole("img", { name: "datAInsights" });
    await expect(logo).toHaveClass("di-sb-brand-logo");
    const open = markIn(logo);
    await userEvent.click(canvas.getByRole("button", { name: "Toggle navigation" }));
    await expect(nav).toHaveAttribute("data-state", "collapsed");
    await settled(nav);
    const mark = canvas.getByRole("img", { name: "datAInsights" });
    await expect(mark).toHaveClass("di-sb-brand-mark");
    // Collapsing hides the wordmark: the mark keeps its size and its row.
    const rail = mark.getBoundingClientRect();
    await expect(Math.abs(rail.height - open.height)).toBeLessThan(0.5);
    await expect(Math.abs(rail.top + rail.height / 2 - open.middle)).toBeLessThan(1);
    await expect(canvas.getByRole("button", { name: "Toggle navigation" })).toHaveAttribute("aria-expanded", "false");

    await userEvent.keyboard("{Control>}b{/Control}");
    await expect(nav).toHaveAttribute("data-state", "expanded");
  },
};

export const Collapsed: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  render: (args) => <SampleSidebar label={args.label} closeLabel={args.closeLabel} defaultExpanded={false} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Sections" });
    await expect(nav).toHaveAttribute("data-state", "collapsed");
    const body = within(canvasElement.ownerDocument.body);
    // The rail loads its tooltips on demand; the item is hovered again once they are there. The first load is a
    // cold module the dev server transforms on request, which took over 3s while eight test projects ran at once.
    await waitFor(
      async () => {
        await userEvent.hover(within(nav).getByRole("link", { name: "Sources" }));
        await expect(await body.findByText("Sources", { selector: ".di-tooltip" }, { timeout: 600 })).toBeVisible();
      },
      { timeout: 10000 },
    );
  },
};

export const GroupsAndBadges: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  render: (args) => <SampleSidebar label={args.label} closeLabel={args.closeLabel} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Sections" });
    await expect(within(nav).getByRole("group", { name: "Records" })).toBeVisible();
    const alerts = within(nav).getByRole("link", { name: "Alerts 3" });
    await userEvent.click(alerts);
    await expect(alerts).toHaveAttribute("aria-current", "page");
    await expect(within(nav).getByRole("link", { name: "Findings 12" })).not.toHaveAttribute("aria-current");
    await expect(canvas.getByRole("heading", { level: 1, name: "Alerts" })).toBeVisible();
  },
};

export const Remembered: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  beforeEach: () => {
    window.localStorage.setItem("di-sidebar-story", "collapsed");
    return () => window.localStorage.removeItem("di-sidebar-story");
  },
  render: (args) => <SampleSidebar label={args.label} closeLabel={args.closeLabel} storageKey="di-sidebar-story" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("navigation", { name: "Sections" })).toHaveAttribute("data-state", "collapsed");
    await userEvent.click(canvas.getByRole("button", { name: "Toggle navigation" }));
    await waitFor(() => expect(window.localStorage.getItem("di-sidebar-story")).toBe("expanded"));
  },
};

export const MobileDrawer: Story = {
  parameters: {
    viewport: { options: { phone: { name: "Phone", styles: { width: "390px", height: "844px" }, type: "mobile" } } },
  },
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone", isRotated: false } },
  render: (args) => <SampleSidebar label={args.label} closeLabel={args.closeLabel} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await expect(canvas.queryByRole("navigation", { name: "Sections" })).toBeNull();

    const trigger = canvas.getByRole("button", { name: "Toggle navigation" });
    await userEvent.click(trigger);
    // The drawer is a lazy chunk; on a busy test run its first load can outlast the default second.
    const drawer = await body.findByRole("dialog", { name: "Sections" }, { timeout: 5000 });
    await waitFor(() => expect(drawer).toBeVisible());
    await waitFor(() => expect(drawer.contains(canvasElement.ownerDocument.activeElement)).toBe(true));

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());

    await userEvent.click(trigger);
    await body.findByRole("dialog", { name: "Sections" });
    await userEvent.click(canvasElement.ownerDocument.querySelector<HTMLElement>(".di-sb-backdrop")!);
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());

    await userEvent.click(trigger);
    const reopened = await body.findByRole("dialog", { name: "Sections" });
    await userEvent.tab({ shift: true });
    await waitFor(() => expect(reopened.contains(canvasElement.ownerDocument.activeElement)).toBe(true));
    await userEvent.click(within(reopened).getByRole("link", { name: "Sources" }));
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
  },
};

/** The drawer open on a phone: it comes from the inline start over a scrim, with the page behind it. */
export const MobileDrawerOpen: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone", isRotated: false } },
  render: (args) => <SampleSidebar label={args.label} closeLabel={args.closeLabel} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "Toggle navigation" }));
    const drawer = await body.findByRole("dialog", { name: "Sections" }, { timeout: 5000 });
    await waitFor(() => expect(Math.round(drawer.getBoundingClientRect().left)).toBe(0));
  },
};

/*
 * The bar on a phone and a tablet: one row, the trigger, the page's name and
 * one overflow button, in every density. Its height is measured, not looked at.
 */
async function barIsOneRow(canvasElement: HTMLElement, width: number) {
  const doc = canvasElement.ownerDocument;
  await expect(doc.defaultView!.innerWidth).toBe(width);
  const bar = canvasElement.querySelector<HTMLElement>(".di-topbar")!;
  const height = parseFloat(getComputedStyle(bar).height);
  const box = bar.getBoundingClientRect();
  await expect(box.height).toBe(height);
  for (const part of bar.querySelectorAll<HTMLElement>(".di-topbar-start > *, .di-top-actions > *")) {
    const own = part.getBoundingClientRect();
    await expect(own.top, part.className).toBeGreaterThanOrEqual(box.top);
    await expect(own.bottom, part.className).toBeLessThanOrEqual(box.bottom);
    await expect(own.right, part.className).toBeLessThanOrEqual(box.right);
  }
  await expect(doc.documentElement.scrollWidth).toBeLessThanOrEqual(doc.documentElement.clientWidth);
}

function phoneBar(width: number, words: Words, folds: boolean): Story {
  return {
    parameters: {
      viewport: { options: { bar: { name: "Bar", styles: { width: width + "px", height: "844px" }, type: "mobile" } } },
    },
    tags: ["pinned-viewport"],
    globals: { viewport: { value: "bar", isRotated: false } },
    render: (args) => <SampleSidebar label={args.label} closeLabel={args.closeLabel} words={words} />,
    play: async ({ canvasElement }) => {
      await barIsOneRow(canvasElement, width);
      const canvas = within(canvasElement);
      const folded = canvas.queryByRole("button", { name: words.more }) !== null;
      await expect(folded).toBe(folds);
      if (!folded) return;
      // The button shown while the popover loads is replaced by its trigger: act on the trigger, which says it is closed.
      const more = await canvas.findByRole("button", { name: words.more, expanded: false }, { timeout: 5000 });
      const body = within(canvasElement.ownerDocument.body);
      await userEvent.click(more);
      const panel = await body.findByRole("dialog", { name: words.more });
      await waitFor(() => expect(within(panel).getByRole("button", { name: words.refresh })).toBeVisible());
      await expect(within(panel).getByText(words.demo)).toBeVisible();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body.queryByRole("dialog", { name: words.more })).toBeNull());
      await waitFor(() => expect(more).toHaveFocus());
    },
  };
}

/** A phone: the status and the refresh fold into one overflow button; the bar stays one row. */
export const PhoneBar: Story = phoneBar(390, english, true);
/** The smallest phone, with the German words: the name truncates, the end folds. */
export const PhoneBarGerman: Story = phoneBar(360, german, true);
/** German on a phone at 390. */
export const PhoneBarGerman390: Story = phoneBar(390, german, true);
/** A tablet in portrait, under the drawer breakpoint: the English end fits beside the name. */
export const TabletBar: Story = phoneBar(768, english, false);
/** The same tablet in German: the longer words still fit beside a readable name, on one row. */
export const TabletBarGerman: Story = phoneBar(768, german, false);

/** A desk: the end stays inline on one row, in German too. */
export const DeskBarGerman: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  render: (args) => <SampleSidebar label={args.label} closeLabel={args.closeLabel} words={german} />,
  play: async ({ canvasElement }) => {
    await barIsOneRow(canvasElement, canvasElement.ownerDocument.defaultView!.innerWidth);
    await expect(within(canvasElement).queryByRole("button", { name: german.more })).toBeNull();
  },
};

function WorkspaceSwitcher() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("Northwind Security");
  return (
    <Menu
      open={open}
      onOpenChange={setOpen}
      label="Switch workspace"
      align="start"
      trigger={(props) => (
        <SidebarMenuButton label={current} menu {...props}>
          <BuildingComplex />
        </SidebarMenuButton>
      )}
    >
      <MenuGroup label="Workspaces">
        {["Northwind Security", "Harbor Labs"].map((name) => (
          <MenuItem
            key={name}
            checked={name === current}
            onSelect={() => {
              setCurrent(name);
              setOpen(false);
            }}
          >
            {name}
          </MenuItem>
        ))}
      </MenuGroup>
    </Menu>
  );
}

/** The header item opens a menu to switch context; the chevron says so. It sits in the shell, above the sections. */
export const ContextSwitcher: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  render: (args) => (
    <SidebarProvider>
      <Sidebar label={args.label} closeLabel={args.closeLabel}>
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <WorkspaceSwitcher />
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton label="Overview" href="#/overview" active>
                  <Gauge />
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton label="Findings" href="#/findings">
                  <FileSearch />
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <AppShellBar>
          <SidebarTrigger label="Toggle navigation" />
          <Breadcrumb label="Breadcrumb" items={[{ label: "Overview" }]} />
        </AppShellBar>
        <AppShellContent>
          <PageHeader>
            <PageHeaderTitle>Overview</PageHeaderTitle>
          </PageHeader>
        </AppShellContent>
      </SidebarInset>
    </SidebarProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
    await expect(canvasElement.querySelector(".di-sb")!.getBoundingClientRect().width).toBeGreaterThan(0);
    await userEvent.click(canvas.getByRole("button", { name: "Northwind Security" }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(body.getByRole("menuitemradio", { name: "Harbor Labs" }));
    await expect(canvas.getByRole("button", { name: "Harbor Labs" })).toBeVisible();
  },
};

function AccountDialog() {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* A button, not an item: choosing an item closes the drawer on a phone. */}
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Account
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Account"
        closeLabel="Close"
        placement="center"
        size="sm"
      >
        <p>Nora Feld, nora.feld@data-insights.ai</p>
      </Dialog>
    </>
  );
}

function PersonFlyout() {
  const [open, setOpen] = useState(false);
  const [actions, setActions] = useState(false);
  return (
    <Flyout id="person" title="Nora Feld" open={open} onOpenChange={setOpen}>
      <FlyoutTrigger>
        <Button variant="secondary" aria-expanded={open} aria-controls="person" onClick={() => setOpen(!open)}>
          Nora Feld
        </Button>
      </FlyoutTrigger>
      <FlyoutItems label="Recent" unreadLabel="unread">
        <FlyoutItem title="Opened the March register" time="09:12" href="#register" />
      </FlyoutItems>
      <Menu
        open={actions}
        onOpenChange={setActions}
        label="Actions for Nora Feld"
        trigger={(props) => (
          <Button variant="secondary" size="sm" {...props}>
            Actions
          </Button>
        )}
      >
        <MenuItem onSelect={() => setActions(false)}>Send a message</MenuItem>
      </Menu>
    </Flyout>
  );
}

/**
 * On a phone one Escape closes one layer: a menu, a dialog or a flyout
 * opened from the drawer closes on its own Escape and leaves the drawer
 * open; the next Escape closes the drawer.
 */
export const DrawerLayers: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone", isRotated: false } },
  render: (args) => (
    <SidebarProvider>
      <Sidebar label={args.label} closeLabel={args.closeLabel}>
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <WorkspaceSwitcher />
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarFooter>
          <PersonFlyout />
          <AccountDialog />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <AppShellBar>
          <SidebarTrigger label="Toggle navigation" />
          <Breadcrumb label="Breadcrumb" items={[{ label: "Overview" }]} />
        </AppShellBar>
        <AppShellContent>
          <PageHeader>
            <PageHeaderTitle>Overview</PageHeaderTitle>
          </PageHeader>
        </AppShellContent>
      </SidebarInset>
    </SidebarProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "Toggle navigation" }));
    const drawer = await body.findByRole("dialog", { name: "Sections" }, { timeout: 5000 });

    const switcher = within(drawer).getByRole("button", { name: "Northwind Security" });
    await userEvent.click(switcher);
    const menu = body.getByRole("menu", { name: "Switch workspace" });
    await waitFor(() => expect(menu).toBeVisible());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
    await expect(drawer).toHaveAttribute("data-open");
    await expect(switcher).toHaveFocus();

    const account = within(drawer).getByRole("button", { name: "Account" });
    await userEvent.click(account);
    const dialog = await body.findByRole("dialog", { name: "Account" });
    await waitFor(() => expect(dialog).toBeVisible());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(body.queryByRole("dialog", { name: "Account" })).toBeNull());
    await expect(drawer).toHaveAttribute("data-open");
    await waitFor(() => expect(account).toHaveFocus());

    const person = within(drawer).getByRole("button", { name: "Nora Feld" });
    await userEvent.click(person);
    const card = await body.findByRole("dialog", { name: "Nora Feld" });
    await waitFor(() => expect(card).toHaveFocus());
    // A menu in the card: the first Escape closes the menu, the next the card.
    const actions = within(card).getByRole("button", { name: "Actions" });
    await userEvent.click(actions);
    await waitFor(() => expect(body.getByRole("menu", { name: "Actions for Nora Feld" })).toBeVisible());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
    await expect(card).toBeVisible();
    await expect(actions).toHaveFocus();
    await expect(drawer).toHaveAttribute("data-open");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(body.queryByRole("dialog", { name: "Nora Feld" })).toBeNull());
    await expect(drawer).toHaveAttribute("data-open");
    await expect(person).toHaveFocus();

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(body.queryByRole("dialog", { name: "Sections" })).toBeNull());
  },
};

/** `SidebarFooter` is pinned to the end even when it is written first. */
export const FooterWrittenFirst: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  render: (args) => (
    <SidebarProvider>
      <Sidebar label={args.label} closeLabel={args.closeLabel}>
        <SidebarFooter>
          <span>Nora Feld</span>
        </SidebarFooter>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton label="Overview" href="#/overview">
                  <Gauge />
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <AppShellBar>
          <SidebarTrigger label="Toggle navigation" />
          <Breadcrumb label="Breadcrumb" items={[{ label: "Overview" }]} />
        </AppShellBar>
        <AppShellContent>
          <h1>Overview</h1>
        </AppShellContent>
      </SidebarInset>
    </SidebarProvider>
  ),
  play: async ({ canvasElement }) => {
    const footer = canvasElement.querySelector(".di-sb-footer")!;
    const content = canvasElement.querySelector(".di-sb-content")!;
    await expect(footer.getBoundingClientRect().top).toBeGreaterThan(content.getBoundingClientRect().top);
    await expect(content.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Free text in the footer starts on the same edge as the group label and an item's row content.
    const textLeft = (el: Element) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect().left;
    };
    const label = textLeft(canvasElement.querySelector(".di-sb-group-label")!);
    await expect(Math.abs(textLeft(within(footer as HTMLElement).getByText("Nora Feld")) - label)).toBeLessThanOrEqual(
      0.5,
    );
    const row = canvasElement.querySelector<HTMLElement>(".di-sb-button")!;
    await expect(
      Math.abs(row.getBoundingClientRect().left + parseFloat(getComputedStyle(row).paddingLeft) - label),
    ).toBeLessThanOrEqual(0.5);
  },
};

const itemType = "application/x-example-item";

/* Groups a person arranges: each collapses by its heading, has its menu at the heading's end, and
   takes an item dragged onto it; the menu moves the group from the keyboard. */
function ArrangedSidebar({
  label,
  closeLabel,
  defaultExpanded = true,
}: {
  label: string;
  closeLabel: string;
  defaultExpanded?: boolean;
}) {
  const [groups, setGroups] = useState([
    { id: "Pinned", collapsed: false, items: ["alerts"] },
    { id: "Monitor", collapsed: false, items: ["overview", "findings"] },
    { id: "Records", collapsed: true, items: ["sources", "archive"] },
  ]);
  const [menu, setMenu] = useState<string | null>(null);
  const all = [...sections, ...records];
  const change = (id: string, next: (g: (typeof groups)[number]) => (typeof groups)[number]) =>
    setGroups((gs) => gs.map((g) => (g.id === id ? next(g) : g)));
  const moveUp = (id: string) =>
    setGroups((gs) => {
      const at = gs.findIndex((g) => g.id === id);
      if (at < 1) return gs;
      const out = [...gs];
      [out[at - 1], out[at]] = [out[at]!, out[at - 1]!];
      return out;
    });
  return (
    <SidebarProvider skipLabel="Skip to content" defaultExpanded={defaultExpanded}>
      <Sidebar label={label} closeLabel={closeLabel}>
        <SidebarContent>
          {groups.map((group) => (
            <SidebarGroup
              key={group.id}
              collapsed={group.collapsed}
              onCollapsedChange={(collapsed) => change(group.id, (g) => ({ ...g, collapsed }))}
              dropTypes={[itemType]}
              onDrop={(data) => {
                const item = data.getData(itemType);
                setGroups((gs) =>
                  gs.map((g) => ({
                    ...g,
                    items:
                      g.id === group.id
                        ? [...g.items.filter((i) => i !== item), item]
                        : g.items.filter((i) => i !== item),
                  })),
                );
              }}
            >
              <SidebarGroupLabel>{group.id}</SidebarGroupLabel>
              <SidebarGroupAction>
                <Menu
                  open={menu === group.id}
                  onOpenChange={(open) => setMenu(open ? group.id : null)}
                  label={`Options for ${group.id}`}
                  align="end"
                  trigger={(props) => (
                    <Button {...props} variant="ghost" size="sm" aria-label={`Options for ${group.id}`}>
                      <Settings aria-hidden />
                    </Button>
                  )}
                >
                  <MenuItem onSelect={() => moveUp(group.id)}>Move up</MenuItem>
                </Menu>
              </SidebarGroupAction>
              <SidebarMenu>
                {group.collapsed
                  ? null
                  : group.items.map((id) => {
                      const item = all.find((i) => i.id === id)!;
                      return (
                        <SidebarMenuItem key={id}>
                          <SidebarMenuButton
                            label={item.label}
                            href={`#/${id}`}
                            draggable
                            onDragStart={(event) => event.dataTransfer.setData(itemType, id)}
                          >
                            {item.icon}
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <AppShellContent>
          <PageHeader eyebrow="Record" lede="Drag an entry onto a group, or arrange the groups from their menus.">
            <PageHeaderTitle>Arranged groups</PageHeaderTitle>
          </PageHeader>
        </AppShellContent>
      </SidebarInset>
    </SidebarProvider>
  );
}

export const ArrangedGroups: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  render: (args) => <ArrangedSidebar label={args.label} closeLabel={args.closeLabel} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Sections" });
    const group = within(nav).getByRole("group", { name: "Records" });
    const heading = within(group).getByRole("button", { name: "Records" });
    await expect(heading).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(heading);
    await expect(heading).toHaveAttribute("aria-expanded", "true");
    await expect(within(group).getByRole("link", { name: "Sources" })).toBeVisible();

    const data = new DataTransfer();
    within(group)
      .getByRole("link", { name: "Sources" })
      .dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: data }));
    const pinned = within(nav).getByRole("group", { name: "Pinned" });
    pinned.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: data }));
    await waitFor(() => expect(pinned).toHaveAttribute("data-drop", "over"));
    // Passing onto an item of the group keeps the ring: no flicker.
    pinned.dispatchEvent(
      new DragEvent("dragleave", {
        bubbles: true,
        dataTransfer: data,
        relatedTarget: within(pinned).getByRole("link", { name: "Alerts" }),
      }),
    );
    await expect(pinned).toHaveAttribute("data-drop", "over");
    pinned.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: data }));
    await waitFor(() => expect(within(pinned).getByRole("link", { name: "Sources" })).toBeVisible());
    await expect(pinned).not.toHaveAttribute("data-drop");

    await userEvent.click(within(nav).getByRole("button", { name: "Options for Records" }));
    await userEvent.click(canvas.getByRole("menuitem", { name: "Move up" }));
    const headings = [...nav.querySelectorAll(".di-sb-group-toggle")].map((h) => h.textContent);
    await expect(headings).toEqual(["Pinned", "Records", "Monitor"]);
  },
};

/* Headings with two actions beside them, one a single long word, as a product's messaging sidebar has them. */
const headed = [
  { name: "Channels", items: ["overview", "findings"] },
  { name: "Direct messages", items: ["alerts"] },
  { name: "Weitergeleitete Benachrichtigungen", items: ["archive"] },
];

function HeadedSidebar({ label, closeLabel }: { label: string; closeLabel: string }) {
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const all = [...sections, ...records];
  return (
    <SidebarProvider skipLabel="Skip to content">
      <Sidebar label={label} closeLabel={closeLabel}>
        <SidebarContent>
          {headed.map((group) => (
            <SidebarGroup
              key={group.name}
              collapsed={collapsed.includes(group.name)}
              onCollapsedChange={(c) =>
                setCollapsed((cs) => (c ? [...cs, group.name] : cs.filter((n) => n !== group.name)))
              }
            >
              <SidebarGroupLabel>{group.name}</SidebarGroupLabel>
              <SidebarGroupAction>
                <Button variant="ghost" size="sm" iconOnly aria-label={`Add to ${group.name}`}>
                  <Plus aria-hidden />
                </Button>
                <Button variant="ghost" size="sm" iconOnly aria-label={`Options for ${group.name}`}>
                  <Settings aria-hidden />
                </Button>
              </SidebarGroupAction>
              <SidebarMenu>
                {collapsed.includes(group.name)
                  ? null
                  : group.items.map((id) => {
                      const item = all.find((i) => i.id === id)!;
                      return (
                        <SidebarMenuItem key={id}>
                          <SidebarMenuButton label={item.label} href={`#/${id}`}>
                            {item.icon}
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <AppShellContent>
          <PageHeader eyebrow="Record">
            <PageHeaderTitle>Headings beside actions</PageHeaderTitle>
          </PageHeader>
        </AppShellContent>
      </SidebarInset>
    </SidebarProvider>
  );
}

/**
 * A group's heading with its actions beside it stays on one line in every
 * density and never breaks inside a word: a heading longer than its room
 * ends in an ellipsis, and its button keeps the whole name.
 */
export const HeadingsBesideActions: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "wide", isRotated: false } },
  render: (args) => <HeadedSidebar label={args.label} closeLabel={args.closeLabel} />,
  play: async ({ canvasElement }) => {
    const nav = within(canvasElement).getByRole("navigation", { name: "Sections" });
    for (const { name } of headed) {
      const heading = within(nav).getByRole("button", { name }).querySelector<HTMLElement>(".di-sb-group-name")!;
      const range = document.createRange();
      range.selectNodeContents(heading);
      const lines = new Set([...range.getClientRects()].filter((r) => r.width >= 1).map((r) => Math.round(r.top)));
      await expect(lines.size, `${name} on one line`).toBe(1);
      if (heading.scrollWidth > heading.clientWidth)
        await expect(getComputedStyle(heading).textOverflow, `${name} cut with an ellipsis`).toBe("ellipsis");
    }
    // A short name has its room in every density; "Direct messages" beside a chevron and two actions is cut in spacious only.
    const whole =
      document.documentElement.dataset.density === "spacious" ? ["Channels"] : ["Channels", "Direct messages"];
    for (const name of whole) {
      const heading = within(nav).getByRole("button", { name }).querySelector<HTMLElement>(".di-sb-group-name")!;
      await expect(heading.scrollWidth, `${name} whole`).toBeLessThanOrEqual(heading.clientWidth);
    }
  },
};

export const ArrangedGroupsInTheRail: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  render: (args) => <ArrangedSidebar label={args.label} closeLabel={args.closeLabel} defaultExpanded={false} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Sections" });
    // The rail keeps each group's name, not its heading button.
    await expect(within(nav).getByRole("group", { name: "Records" })).toBeInTheDocument();
    await expect(nav.querySelector(".di-sb-group-toggle")).toBeNull();
    (document.activeElement as HTMLElement | null)?.blur();
    const stops: Element[] = [];
    for (let i = 0; i < 12; i++) {
      await userEvent.tab();
      if (document.activeElement) stops.push(document.activeElement);
    }
    await expect(stops.some((el) => nav.contains(el))).toBe(true);
    await expect(
      stops.filter(
        (el) => el.closest(".di-sb-group-head") !== null && el.matches(".di-sb-group-label, .di-sb-group-label *"),
      ),
    ).toEqual([]);
  },
};

/* Rows as a messaging sidebar has them: a count and an options menu per row. */
const actioned = [
  { id: "overview", label: "Overview", icon: <Gauge />, badge: "@2", badgeTone: "alert" as const },
  { id: "findings", label: "Findings with a name longer than the row", icon: <ShieldExclamationPoint />, badge: "12" },
  { id: "sources", label: "Sources", icon: <FileSearch /> },
];

function ActionedSidebar({ label, closeLabel }: { label: string; closeLabel: string }) {
  const [menu, setMenu] = useState<string | null>(null);
  return (
    <SidebarProvider skipLabel="Skip to content">
      <Sidebar label={label} closeLabel={closeLabel}>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Channels</SidebarGroupLabel>
            <SidebarMenu>
              {actioned.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    label={item.label}
                    href={`#/${item.id}`}
                    {...(item.badge ? { badge: item.badge, badgeTone: item.badgeTone } : {})}
                  >
                    {item.icon}
                  </SidebarMenuButton>
                  <SidebarMenuAction>
                    <Menu
                      open={menu === item.id}
                      onOpenChange={(open) => setMenu(open ? item.id : null)}
                      label={`Options for ${item.label}`}
                      align="end"
                      trigger={(props) => (
                        <Button {...props} variant="ghost" size="sm" iconOnly aria-label={`Options for ${item.label}`}>
                          <Ellipsis aria-hidden />
                        </Button>
                      )}
                    >
                      <MenuItem onSelect={() => undefined}>Mute</MenuItem>
                    </Menu>
                  </SidebarMenuAction>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <AppShellContent>
          <PageHeader eyebrow="Record" lede="Point at a row or tab to its options: the menu takes the count's place.">
            <PageHeaderTitle>Row actions</PageHeaderTitle>
          </PageHeader>
        </AppShellContent>
      </SidebarInset>
    </SidebarProvider>
  );
}

/**
 * A row's action and its badge share one slot at the row's end: the badge
 * at rest, the action on hover, on focus within the row and while its menu
 * is open. A row without a badge keeps the slot free, so its label never
 * runs under the action.
 */
export const RowActions: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  render: (args) => <ActionedSidebar label={args.label} closeLabel={args.closeLabel} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Sections" });
    const row = within(nav)
      .getByRole("link", { name: /Overview/ })
      .closest("li")!;
    const badge = row.querySelector<HTMLElement>(".di-sb-badge")!;
    const action = row.querySelector<HTMLElement>(".di-sb-menu-action")!;
    const shown = (el: HTMLElement) => getComputedStyle(el).opacity;
    await expect(shown(badge)).toBe("1");
    await expect(shown(action)).toBe("0");

    // A touch screen has no hover: the badge stays, the action is not drawn.
    if (matchMedia("(hover: none)").matches) {
      await expect(getComputedStyle(action).display).toBe("none");
      return;
    }

    // One slot: the action lies on the badge, not beside it.
    const b = badge.getBoundingClientRect();
    const a = action.querySelector("button")!.getBoundingClientRect();
    await expect(Math.round(a.right)).toBe(Math.round(b.right));
    await expect(a.left).toBeLessThanOrEqual(b.left + 1);

    const trigger = within(row).getByRole("button", { name: "Options for Overview" });
    trigger.focus();
    await waitFor(() => expect(shown(action)).toBe("1"));
    await expect(shown(badge)).toBe("0");
    // The count stays in the link's name while it fades.
    await expect(within(nav).getByRole("link", { name: /@2/ })).toBeInTheDocument();

    await userEvent.click(trigger);
    await waitFor(() => expect(canvas.getByRole("menuitem", { name: "Mute" })).toBeVisible());
    await expect(shown(action)).toBe("1");
    await expect(shown(badge)).toBe("0");
    await userEvent.keyboard("{Escape}");

    // Without a badge the label stops before the action's slot.
    const plain = within(nav).getByRole("link", { name: "Sources" });
    const slot = plain.closest("li")!.querySelector("button")!.getBoundingClientRect();
    await expect(plain.querySelector(".di-sb-label")!.getBoundingClientRect().right).toBeLessThanOrEqual(slot.left);
  },
};
