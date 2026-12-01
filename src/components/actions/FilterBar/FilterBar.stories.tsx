import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Page } from "../../layout/page/Page";
import { Panel } from "../../layout/page/Panel";
import { FilterSelect } from "../../forms/select/FilterSelect";
import { Button } from "../Button";
import { SearchField } from "../../forms/text/SearchField";
import { TextField } from "../../forms/text/TextField";
import { RecordCard } from "../../records/RecordCard";
import { Stack } from "../../layout/arrange/Stack";
import { FilterBar, FilterBarEnd, FilterBarItem, FilterBarSheet } from "./FilterBar";
import { CaseFilterBar, none, type Criteria } from "./FilterBar.sample";

const meta = {
  title: "Actions/FilterBar",
  component: FilterBar,
  tags: ["layer:block", "autodocs"],
  args: {
    label: "Filter cases",
    filtersLabel: "Filters",
    countUnit: "set",
    closeLabel: "Close",
    doneLabel: "Done",
    clearLabel: "Clear all",
    count: 0,
    role: "search",
    sheet: "complete",
    children: null,
  },
  argTypes: { children: { control: false } },
} satisfies Meta<typeof FilterBar>;

export default meta;
type Story = StoryObj<typeof meta>;

const inBar = (bar: HTMLElement) =>
  Array.from(bar.querySelectorAll<HTMLElement>(":scope > [data-filter-item]")).map((cell) => cell.dataset.filterItem);

const order = ["search", "severity", "owner", "view", "sort"];

const set: Criteria = { ...none, severity: "high", owner: "me", sort: "severity" };

const phone = () => window.innerWidth <= 600;

/** The bar on the panel of the list it filters, with a few rows under it, as a product shows it. */
function CaseList({ initial = none, sticky }: { initial?: Criteria; sticky?: "top" }) {
  return (
    <Page>
      <Panel title="Cases" heading={2}>
        <Stack gap={12}>
          <CaseFilterBar initial={initial} sticky={sticky} />
          <div>
            <RecordCard
              layout="row"
              heading={false}
              title="Phishing wave on the finance mailboxes"
              href="#case-1"
              description="Twelve reports since Monday, all from one sender domain."
            />
            <RecordCard
              layout="row"
              heading={false}
              title="Outdated agent on srv-fs-02"
              href="#case-2"
              description="The agent stopped reporting after the last update."
            />
          </div>
        </Stack>
      </Panel>
    </Page>
  );
}

/**
 * Nothing set, wide enough for everything: the search takes the free width,
 * each filter is a button that names itself ("Severity") and the sort its order ("Sort by: Newest"), the trigger
 * stands for the sheet's own field, the menu ends the row. No band: the row
 * stands on the panel it filters.
 */
export const AboveAList: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk" } },
  render: () => <CaseList />,
  play: async ({ canvasElement }) => {
    if (phone()) return;
    const canvas = within(canvasElement);
    const bar = canvas.getByRole("search", { name: "Filter cases" });
    await waitFor(() => expect(inBar(bar)).toEqual(order));
    await expect(getComputedStyle(bar).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    // A filter is a menu of checkmarked choices; choosing one names it on the button and marks the button set.
    await userEvent.click(canvas.getByRole("button", { name: "Severity" }));
    const menu = within(await canvas.findByRole("menu", { name: "Severity" }));
    await expect(menu.getByRole("menuitemradio", { name: "Any severity" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(menu.getByRole("menuitemradio", { name: "High" }));
    const severity = canvas.getByRole("button", { name: "Severity: High" });
    await expect(severity).toHaveFocus();
    await expect(severity).toHaveClass("is-set");
    // The sort is never set: it orders the list.
    await expect(canvas.getByRole("button", { name: "Sort by: Newest" })).not.toHaveClass("is-set");
    // The sheet holds every filter as a labelled group; it applies live, Done only closes, clear clears.
    await userEvent.click(canvas.getByRole("button", { name: "Filters" }));
    const sheet = within(await within(document.body).findByRole("dialog", { name: "Filters" }));
    const group = within(sheet.getByRole("group", { name: "Severity" }));
    await expect(group.getByRole("radio", { name: "High" })).toBeChecked();
    await expect(sheet.getByRole("group", { name: "Sort by" })).toBeVisible();
    await expect(sheet.queryByLabelText("Search cases")).toBeNull();
    await userEvent.type(sheet.getByLabelText("Tag"), "phishing");
    await userEvent.click(group.getByRole("radio", { name: "Critical" }));
    await expect(canvas.getByRole("button", { name: "Severity: Critical" })).toBeVisible();
    await userEvent.click(sheet.getByRole("button", { name: "Done" }));
    await waitFor(() => expect(canvas.getByRole("button", { name: "Filters, 1 set" })).toHaveFocus());
    await userEvent.click(canvas.getByRole("button", { name: "Filters, 1 set" }));
    const again = within(await within(document.body).findByRole("dialog", { name: "Filters" }));
    await userEvent.click(again.getByRole("button", { name: "Clear all" }));
    await expect(again.getByLabelText("Tag")).toHaveValue("");
    await expect(canvas.getByRole("button", { name: "Severity" })).not.toHaveClass("is-set");
    await userEvent.keyboard("{Escape}");
  },
};

/** Filters set: each set filter takes the selection look and shows its choice after its name ("Severity: High"); the sort shows its order, never set. */
export const FiltersSet: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk" } },
  render: () => <CaseList initial={set} />,
  play: async ({ canvasElement }) => {
    if (phone()) return;
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Severity: High" })).toHaveClass("is-set");
    await expect(canvas.getByRole("button", { name: "Owner: Assigned to me" })).toHaveClass("is-set");
    // Spacious takes more room: the sort may fold into the sheet.
    const sort = canvas.queryByRole("button", { name: "Sort by: Severity" });
    if (sort) await expect(sort).not.toHaveClass("is-set");
  },
};

/** The keyboard alone: Tab to a filter, Arrow Down opens its menu, the arrows move, Enter chooses, focus returns. */
export const Keyboard: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk" } },
  render: () => <CaseList />,
  play: async ({ canvasElement }) => {
    if (phone()) return;
    const canvas = within(canvasElement);
    const owner = canvas.getByRole("button", { name: "Owner" });
    owner.focus();
    await userEvent.keyboard("{ArrowDown}");
    const menu = within(await canvas.findByRole("menu", { name: "Owner" }));
    await waitFor(() => expect(menu.getByRole("menuitemradio", { name: "Anyone" })).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await waitFor(() => expect(canvas.getByRole("button", { name: "Owner: Assigned to me" })).toHaveFocus());
    await expect(canvas.queryByRole("menu")).toBeNull();
  },
};

/** Sticky over a long list: it takes the ground of the panel it stands on, so rows pass under it unseen. */
export const Sticky: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk" } },
  render: () => <CaseList sticky="top" />,
  play: async ({ canvasElement }) => {
    const bar = within(canvasElement).getByRole("search", { name: "Filter cases" });
    const panel = canvasElement.querySelector<HTMLElement>(".di-panel")!;
    await expect(getComputedStyle(bar).position).toBe("sticky");
    await expect(getComputedStyle(bar).backgroundColor).toBe(getComputedStyle(panel).backgroundColor);
  },
};

/**
 * On a phone, nothing set: one row, the search and the Filters icon (the
 * 44px target on a touch screen); the sheet rises from the bottom edge with
 * every filter and the sort as a group.
 */
export const OnAPhone: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone" } },
  render: () => <CaseList />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bar = canvas.getByRole("search", { name: "Filter cases" });
    if (!phone()) return;
    await waitFor(() => expect(inBar(bar)).toEqual(["search"]));
    const trigger = canvas.getByRole("button", { name: "Filters" });
    await expect(trigger).toHaveClass("di-btn-icon");
    await userEvent.click(trigger);
    const dialog = await within(document.body).findByRole("dialog", { name: "Filters" });
    await expect(dialog).toHaveAttribute("data-placement", "bottom");
    const sheet = within(dialog);
    await expect(sheet.getByRole("group", { name: "Severity" })).toBeVisible();
    await expect(sheet.getByRole("group", { name: "Sort by" })).toBeVisible();
    await userEvent.click(
      within(sheet.getByRole("group", { name: "Owner" })).getByRole("radio", { name: "Unassigned" }),
    );
    await userEvent.click(sheet.getByRole("button", { name: "Done" }));
    await waitFor(() => expect(canvas.getByRole("button", { name: "Filters, 1 set" })).toHaveFocus());
  },
};

/** On a phone with filters set: the icon carries their count, and its name says it ("Filters, 2 set"); the sort is not counted. */
export const OnAPhoneFiltersSet: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone" } },
  render: () => <CaseList initial={set} />,
  play: async ({ canvasElement }) => {
    if (!phone()) return;
    await expect(await within(canvasElement).findByRole("button", { name: "Filters, 2 set" })).toBeVisible();
  },
};

/** On a phone after dark, filters set, the sheet open. */
export const OnAPhoneNight: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone" }, theme: "dark" },
  render: () => <CaseList initial={set} />,
  play: async ({ canvasElement }) => {
    if (!phone()) return;
    await userEvent.click(await within(canvasElement).findByRole("button", { name: "Filters, 2 set" }));
    await expect(await within(document.body).findByRole("dialog", { name: "Filters" })).toBeVisible();
  },
};

/**
 * The bar narrows: items fold from the last written, one row throughout, the
 * rest keep their order, and a filter set inline stays set and is counted on
 * the trigger once it folds.
 */
export const Folding: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk" } },
  render: () => (
    <Page>
      <div data-testid="frame">
        <CaseFilterBar initial={{ ...none, view: "open" }} />
      </div>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const frame = canvas.getByTestId("frame");
    const bar = canvas.getByRole("search", { name: "Filter cases" });
    await waitFor(() => expect(inBar(bar)).toEqual(order));
    const row = bar.getBoundingClientRect().height;
    const seen: string[][] = [];
    for (const width of [900, 760, 640, 560, 500, 420]) {
      frame.style.width = `${width}px`;
      await waitFor(() => expect(bar.scrollWidth).toBeLessThanOrEqual(bar.clientWidth + 1));
      // Below 480px of bar only the search stays.
      if (width < 480) await waitFor(() => expect(inBar(bar)).toEqual(["search"]));
      const shown = inBar(bar) as string[];
      seen.push(shown);
      await expect(bar.getBoundingClientRect().height).toBe(row);
      await expect(shown).toEqual(order.filter((name) => shown.includes(name)));
    }
    for (let i = 1; i < seen.length; i++) await expect(seen[i - 1].slice(0, seen[i].length)).toEqual(seen[i]);
    await expect(seen.at(-1)).toEqual(["search"]);
    // The quick view was set inline; folded, it is counted and still chosen in the sheet.
    const trigger = canvas.getByRole("button", { name: "Filters, 1 set" });
    await userEvent.click(trigger);
    const sheet = within(await within(document.body).findByRole("dialog", { name: "Filters" }));
    await expect(sheet.getByRole("radio", { name: "Open" })).toBeChecked();
    await userEvent.keyboard("{Escape}");
    frame.style.width = "";
    await waitFor(() => expect(inBar(bar)).toEqual(order));
  },
};

/** When the focused control folds, focus moves to the trigger rather than to the page. */
export const FocusWhenFolding: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk" } },
  render: () => (
    <Page>
      <div data-testid="frame">
        <CaseFilterBar />
      </div>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const frame = canvas.getByTestId("frame");
    const bar = canvas.getByRole("search", { name: "Filter cases" });
    await waitFor(() => expect(inBar(bar)).toEqual(order));
    canvas.getByRole("radio", { name: "All" }).focus();
    frame.style.width = "600px";
    await waitFor(() => expect(inBar(bar)).not.toContain("view"));
    await waitFor(() => expect(canvas.getByRole("button", { name: "Filters" })).toHaveFocus());
  },
};

/** `overflow` keeps the sheet to what has folded and to its own fields; with neither, no trigger shows. */
export const OverflowOnly: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk" } },
  args: { sheet: "overflow" },
  render: (args) => (
    <Page>
      <FilterBar {...args}>
        <FilterBarItem name="period">
          {(place) => (
            <FilterSelect
              id="period"
              place={place}
              label="Period"
              value="7d"
              options={[
                { value: "7d", label: "Last 7 days" },
                { value: "30d", label: "Last 30 days" },
              ]}
              onChange={() => undefined}
            />
          )}
        </FilterBarItem>
        <FilterBarEnd>
          <Button variant="secondary">Export</Button>
        </FilterBarEnd>
      </FilterBar>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    if (window.innerWidth <= 600) return;
    await expect(canvas.queryByRole("button", { name: "Filters" })).toBeNull();
    await expect(canvas.getByRole("button", { name: "Period: Last 7 days" })).toBeVisible();
  },
};

/** Fields only the sheet holds (`FilterBarSheet`) keep the trigger in the bar; their count is `count`. */
export const SheetFields: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk" } },
  args: { sheet: "overflow", count: 1 },
  render: (args) => (
    <Page>
      <FilterBar {...args}>
        <FilterBarItem name="search" keep grow>
          {(place) => <SearchField id={place === "sheet" ? "tag-search-sheet" : "tag-search"} label="Search" />}
        </FilterBarItem>
        <FilterBarSheet>
          <TextField id="tag-field" label="Tag" defaultValue="phishing" />
        </FilterBarSheet>
      </FilterBar>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Filters, 1 set" }));
    const sheet = within(await within(document.body).findByRole("dialog", { name: "Filters" }));
    await expect(sheet.getByLabelText("Tag")).toHaveValue("phishing");
    await expect(sheet.queryByLabelText("Search")).toBeNull();
    await userEvent.keyboard("{Escape}");
  },
};

/** With no fields of its own the trigger goes once everything is back, and focus moves to the control that returned. */
export const FocusWhenReturning: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk" } },
  args: { sheet: "overflow" },
  render: (args) => (
    <Page>
      <div data-testid="frame">
        <FilterBar {...args}>
          <FilterBarItem name="search" keep grow>
            {(place) => <SearchField id={place === "sheet" ? "back-search-sheet" : "back-search"} label="Search" />}
          </FilterBarItem>
          <FilterBarItem name="period">
            {(place) => (
              <FilterSelect
                id="back-period"
                place={place}
                label="Period"
                value="7d"
                options={[
                  { value: "7d", label: "Last 7 days" },
                  { value: "30d", label: "Last 30 days" },
                ]}
                onChange={() => undefined}
              />
            )}
          </FilterBarItem>
        </FilterBar>
      </div>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    if (window.innerWidth <= 600) return;
    const frame = canvas.getByTestId("frame");
    frame.style.width = "400px";
    const trigger = await canvas.findByRole("button", { name: "Filters" });
    trigger.focus();
    frame.style.width = "";
    await waitFor(() => expect(canvas.getByRole("button", { name: "Period: Last 7 days" })).toHaveFocus());
    await expect(canvas.queryByRole("button", { name: "Filters" })).toBeNull();
    // The trigger goes while the sheet is open: closing it returns focus to the bar's first control.
    frame.style.width = "400px";
    await userEvent.click(await canvas.findByRole("button", { name: "Filters" }));
    const sheet = within(await within(document.body).findByRole("dialog", { name: "Filters" }));
    frame.style.width = "";
    await waitFor(() => expect(canvas.queryByRole("button", { name: "Filters" })).toBeNull());
    await userEvent.click(sheet.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(canvas.getByLabelText("Search")).toHaveFocus());
  },
};
