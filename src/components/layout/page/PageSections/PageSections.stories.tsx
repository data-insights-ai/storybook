import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { expect, userEvent, within } from "storybook/test";
import { TabNav, TabNavGroup, TabNavLink } from "../../../navigation/TabNav";
import { Page } from "../Page";
import { PageHeader, PageHeaderTitle } from "../PageHeader";
import { Panel } from "../Panel";
import { PageSections, PageSectionsBack, PageSectionsMain, PageSectionsNav } from "./PageSections";

const meta = {
  title: "Layout/Page/PageSections",
  component: PageSections,
  tags: ["layer:pattern", "autodocs"],
  args: { view: "section", children: null },
  argTypes: { children: { control: false } },
} satisfies Meta<typeof PageSections>;

export default meta;
type Story = StoryObj<typeof meta>;

const groups = [
  { label: "Account", links: ["Profile", "Preferences", "Sessions"] },
  { label: "Notifications", links: ["Alerts", "Digest"] },
  { label: "Access", links: ["API keys", "Service accounts", "Single sign-on"] },
  { label: "Data", links: ["Retention", "Export"] },
];

function RouterLink({
  onNavigate,
  href = "",
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { onNavigate: (href: string) => void }) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        event.preventDefault();
        onNavigate(href);
      }}
    >
      {children}
    </a>
  );
}

/** The settings page with its sections: the address names the open one, or none. */
function SettingsPage({ start }: { start: string }) {
  const [open, setOpen] = useState(start);
  const go = (href: string) => setOpen(href.replace("#/settings/", "").replace("#/settings", ""));
  return (
    <Page width="list">
      <PageHeader>
        <PageHeaderTitle>Settings</PageHeaderTitle>
      </PageHeader>
      <PageSections view={open === "" ? "nav" : "section"}>
        <PageSectionsNav>
          <TabNav label="Settings sections" orientation="vertical">
            {groups.map((group) => (
              <TabNavGroup key={group.label} label={group.label}>
                {group.links.map((link) => (
                  <TabNavLink
                    key={link}
                    href={`#/settings/${link}`}
                    active={link === (open || "Profile")}
                    badge={link === "Alerts" ? "2" : undefined}
                    render={<RouterLink onNavigate={go} />}
                  >
                    {link}
                  </TabNavLink>
                ))}
              </TabNavGroup>
            ))}
          </TabNav>
        </PageSectionsNav>
        <PageSectionsMain>
          <PageSectionsBack href="#/settings" render={<RouterLink onNavigate={go} />}>
            All settings
          </PageSectionsBack>
          <PageHeader level={2}>
            <PageHeaderTitle>{open || "Profile"}</PageHeaderTitle>
          </PageHeader>
          <Panel>
            <p>What this section holds.</p>
          </Panel>
        </PageSectionsMain>
      </PageSections>
    </Page>
  );
}

/** On a desk the sections stand in a column beside the open one; a link opens another. */
export const Default: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  render: () => <SettingsPage start="Profile" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Settings sections" });
    await expect(within(nav).getByRole("group", { name: "Access" })).toBeVisible();
    await expect(within(nav).getByRole("link", { name: "Profile" })).toHaveAttribute("aria-current", "page");
    await expect(canvas.queryByRole("link", { name: "All settings" })).toBeNull();
    await userEvent.click(within(nav).getByRole("link", { name: "API keys" }));
    await expect(within(nav).getByRole("link", { name: "API keys" })).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByRole("heading", { name: "API keys", level: 2 })).toBeVisible();
  },
};

/** On a phone the page's own address shows the sections alone; a link opens one under its way back. */
export const OnAPhone: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone", isRotated: false } },
  render: () => <SettingsPage start="" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nav = canvas.getByRole("navigation", { name: "Settings sections" });
    await expect(nav).toBeVisible();
    await expect(canvas.queryByRole("heading", { level: 2 })).toBeNull();
    await userEvent.click(within(nav).getByRole("link", { name: "Retention" }));
    await expect(canvas.getByRole("heading", { name: "Retention", level: 2 })).toBeVisible();
    await expect(canvas.queryByRole("navigation", { name: "Settings sections" })).toBeNull();
    await userEvent.click(canvas.getByRole("link", { name: "All settings" }));
    await expect(canvas.getByRole("navigation", { name: "Settings sections" })).toBeVisible();
    await expect(canvasElement.ownerDocument.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
