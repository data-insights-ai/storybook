import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { PageHeader, PageHeaderTitle } from "../../layout/page/PageHeader";
import { Figure } from "../../figures/Figure";
import { FigureRow } from "../../figures/FigureRow";
import { LinkRow } from "../../actions/LinkRow";
import { TextLink } from "../../text/TextLink";
import { Notice, NoticeTitle } from "../../feedback/Notice";
import { Panel } from "../../layout/page/Panel";
import { Entry, EntryEnd, EntryList } from "../../layout/arrange/EntryList";
import { AppShellContent, AppShellFooter } from "./AppShellContent";

const meta = {
  title: "Shell/AppShellContent",
  tags: ["layer:block", "autodocs"],
  component: AppShellContent,
  parameters: { layout: "fullscreen", docs: { story: { inline: false, height: "560px" } } },
  args: { width: "full", height: "auto", children: null },
  argTypes: {
    width: { control: "inline-radio", options: ["full", "contained"] },
    height: { control: "inline-radio", options: ["auto", "fill"] },
    children: { control: false },
  },
} satisfies Meta<typeof AppShellContent>;

export default meta;
type Story = StoryObj<typeof meta>;

function Overview() {
  return (
    <>
      <PageHeader lede="What the workspace measured this week.">
        <PageHeaderTitle>Overview</PageHeaderTitle>
      </PageHeader>
      <FigureRow label="This week">
        <Figure label="Sources" value="24" />
        <Figure label="Entries sealed" value="4,182" />
        <Figure label="Open cases" value="3" />
      </FigureRow>
    </>
  );
}

/**
 * `full`, the default: the page follows the window, and its blocks sit 24px
 * apart without a margin of their own. A table or a
 * dashboard uses every column it is given.
 */
export const Full: Story = {
  render: (args) => (
    <AppShellContent {...args}>
      <Overview />
    </AppShellContent>
  ),
  play: async ({ canvasElement }) => {
    const main = within(canvasElement).getByRole("main");
    await expect(main).toHaveAttribute("id", "di-content");
    await expect(getComputedStyle(main).rowGap).toBe("24px");
  },
};

/** `contained`: the page stops widening at 1440px, for a product that wants a fixed measure. */
export const Contained: Story = {
  args: { width: "contained" },
  render: (args) => (
    <AppShellContent {...args}>
      <Overview />
    </AppShellContent>
  ),
  play: async ({ canvasElement }) => {
    await expect(getComputedStyle(within(canvasElement).getByRole("main")).maxWidth).toBe("1440px");
  },
};

/** An `AppShellFooter`, a direct child, closes the page: where the data comes from, then the links every page carries. */
export const WithFooter: Story = {
  render: (args) => (
    <AppShellContent {...args}>
      <AppShellFooter note="Built on public records; each source's licence is on the sources page.">
        <LinkRow size="sm" label="Site">
          <TextLink plain href="#">
            Sources
          </TextLink>
          <TextLink plain href="#">
            Terms of service
          </TextLink>
          <TextLink plain href="#">
            Privacy policy
          </TextLink>
        </LinkRow>
      </AppShellFooter>
      <Overview />
    </AppShellContent>
  ),
  play: async ({ canvasElement }) => {
    const main = within(canvasElement).getByRole("main");
    await expect(main.lastElementChild?.tagName).toBe("FOOTER");
    await expect(within(main).getByRole("navigation", { name: "Site" })).toBeTruthy();
  },
};

const readings = Array.from({ length: 40 }, (_, i) => ({
  id: `R-${String(1040 + i)}`,
  gauge: ["North weir", "Mill race", "Lower ford", "Upper sluice"][i % 4],
}));

/**
 * `height="fill"`: a view that scrolls itself. The page is the window below
 * the bar and does not scroll; the line notice takes its line, and the last
 * child, the log, takes the rest and scrolls in its own frame.
 */
export const Fill: Story = {
  args: { height: "fill" },
  render: (args) => (
    <AppShellContent {...args}>
      <Notice variant="line" tone="warn">
        <NoticeTitle>The upper sluice reports every hour instead of every minute.</NoticeTitle>
      </Notice>
      <Panel title="Gauge log">
        <div
          style={{ flex: "1 1 0%", minHeight: 0, overflowY: "auto" }}
          tabIndex={0}
          role="region"
          aria-label="Readings"
        >
          <EntryList>
            {readings.map((r) => (
              <Entry key={r.id}>
                {r.gauge}
                <EntryEnd mono>{r.id}</EntryEnd>
              </Entry>
            ))}
          </EntryList>
        </div>
      </Panel>
    </AppShellContent>
  ),
  play: async ({ canvasElement }) => {
    const main = within(canvasElement).getByRole("main");
    await expect(main.offsetHeight).toBeLessThanOrEqual(window.innerHeight);
    await expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight + 1);
    const log = within(canvasElement).getByRole("region", { name: "Readings" });
    await expect(log.scrollHeight).toBeGreaterThan(log.clientHeight);
  },
};
