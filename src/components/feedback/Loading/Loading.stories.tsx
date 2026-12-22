import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import { Button } from "../../actions/Button";
import { DataTable, TableBody, TableCell, TableColumn, TableHead, TableRow } from "../../tables/DataTable";
import { Stack } from "../../layout/arrange/Stack";
import { Panel, PanelActions } from "../../layout/page/Panel";
import { RecordCard, RecordStatus } from "../../records/RecordCard";
import { AppShellBar, AppShellBarEnd } from "../../shell/AppShellBar";
import { StatusPill } from "../../status/StatusPill";
import { RouteProgress } from "../RouteProgress";
import { Loading } from "./Loading";

const meta = {
  title: "Feedback/Loading",
  component: Loading,
  tags: ["layer:primitive", "autodocs"],
  parameters: {
    docs: {
      description: {
        component: [
          "**Purpose:** tells the reader that something is on its way when there is no count to give, in the shape of what is coming.",
          "**When to use:** a short wait for one value or action (`inline`), the application starting before there is a shell (`app`), a page or a table whose data is loading (`list`, `detail`, `form`, `table`), or the rows of a list whose title, search and filters already stand (`rows`). **When not to:** a wait with a count (rows imported, files sent) is `Progress`; a page change inside the shell is `RouteProgress` in the bar plus a page shape here; holding any other content back for the first moments is `Delayed`; a quota such as “1 of 10 seats used” is a `LevelMeter`, not a wait.",
          "**Anatomy:** one status region holding the label, and for `inline` a turning ring before it, for `app` the mark above it; the page and table shapes draw the header, toolbar, table frame, panels or fields they stand in for, with bars where the values will be; `rows` draws rows only, each a title over a line and a value at its end.",
          "**Variants:** `shape`. `rows` sets how many rows `list`, `table` and `rows` draw; `index` keeps the place of a `TableIndex` column; a `FilterBar` child (table) keeps the loaded table's filter bar in the frame's head while the rows load, so its search and filters do not jump; `heading={false}` drops the page header when the layout above already shows it.",
          "**States:** nothing appears for the first `delay` ms (150 by default), while the space is already reserved, so a fast answer neither flashes nor shifts the page. Only the bars and dots breathe; with reduced motion everything stands still.",
          "**Content rules:** the label says what is being waited for, as a short sentence in sentence case: “Loading sources”, “Verifying the manifest”. Not “Please wait”, not an ellipsis.",
          '**Accessibility:** `role="status"` with `aria-live="polite"`; the label is the announced text. In the page, table and rows shapes it is visually hidden and every bar is hidden from assistive technology.',
        ].join("\n\n"),
      },
    },
  },
  args: {
    label: "Verifying the manifest",
    shape: "inline",
    rows: 5,
    heading: true,
    index: false,
    delay: 150,
    inset: "none",
  },
  argTypes: {
    label: { control: "text" },
    shape: { control: "inline-radio", options: ["inline", "app", "list", "detail", "form", "table", "rows"] },
    rows: { control: { type: "number" } },
    heading: { control: "boolean" },
    index: { control: "boolean" },
    delay: { control: { type: "number" } },
    inset: { control: "inline-radio", options: ["none", "surface"] },
  },
} satisfies Meta<typeof Loading>;

export default meta;
type Story = StoryObj<typeof meta>;

const sources = [
  { host: "registry.example.org", state: "ok" as const, word: "Running" },
  { host: "mirror.example.net", state: "ok" as const, word: "Running" },
  { host: "feed.example.io", state: "warn" as const, word: "Paused" },
  { host: "archive.example.com", state: "danger" as const, word: "Failed" },
  { host: "index.example.dev", state: "ok" as const, word: "Running" },
];

/**
 * A table on its way, then arriving. The skeleton is the table's own frame,
 * head and row height, so nothing moves when the values land. Press Reload
 * to run it again.
 */
export const Table: Story = {
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [loading, setLoading] = useState(true);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const load = useCallback(() => {
      setLoading(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setLoading(false), 1400);
    }, []);
    useEffect(() => {
      load();
      return () => clearTimeout(timer.current);
    }, [load]);
    return (
      <Panel title="Connected sources" heading={2}>
        <PanelActions>
          <Button variant="secondary" size="sm" onClick={load}>
            Reload
          </Button>
        </PanelActions>
        {loading ? (
          <Loading shape="table" label="Loading sources" rows={sources.length} />
        ) : (
          <DataTable caption="Sources">
            <TableHead>
              <TableColumn>Host</TableColumn>
              <TableColumn align="end">State</TableColumn>
            </TableHead>
            <TableBody>
              {sources.map((row) => (
                <TableRow key={row.host}>
                  <TableCell>{row.host}</TableCell>
                  <TableCell align="end">
                    <StatusPill tone={row.state}>{row.word}</StatusPill>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </DataTable>
        )}
      </Panel>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("status", { name: "Loading sources" })).toBeInTheDocument();
    await expect(canvasElement.querySelectorAll(".di-loading-table")).toHaveLength(1);
    await waitFor(() => expect(canvas.getByRole("table", { name: "Sources" })).toBeInTheDocument(), { timeout: 3000 });
  },
};

/** A short wait inside a panel: the ring and the word that says what is pending. */
export const Inline: Story = {
  render: (args) => (
    <Panel title="Manifest">
      <Loading {...args} />
    </Panel>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText("Verifying the manifest")).toBeVisible());
  },
};

/** `inset="surface"`: in a pane that runs its content to the edges, the wait starts where the pane's title does. */
export const InsetInAPane: Story = {
  args: { inset: "surface", delay: 0, label: "Loading earlier readings" },
  render: (args) => (
    <Panel title="Manifest" padded={false}>
      <Loading {...args} />
      <DataTable caption="Readings">
        <TableHead>
          <TableColumn>Gauge</TableColumn>
          <TableColumn align="end">Level</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>North weir</TableCell>
            <TableCell align="end">1.84 m</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Mill race</TableCell>
            <TableCell align="end">0.62 m</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>
    </Panel>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByText("Manifest").getBoundingClientRect();
    const ring = canvasElement.querySelector<HTMLElement>(".di-loading-ring")!.getBoundingClientRect();
    await expect(Math.abs(ring.left - title.left)).toBeLessThan(1);
    // The table under it keeps a gap from it.
    const wait = canvas.getByRole("status", { name: "Loading earlier readings" }).getBoundingClientRect();
    const table = canvasElement.querySelector(".di-table-wrap, table")!.getBoundingClientRect();
    await expect(table.top - wait.bottom).toBeGreaterThanOrEqual(8);
  },
};

/** In a pane the product draws itself, the wait starts at the pane's own inset, `--di-pane-inset`. */
export const InsetInAProductPane: Story = {
  args: { inset: "surface", delay: 0, label: "Loading earlier readings" },
  render: (args) => (
    <Panel title="Manifest" padded={false}>
      <div style={{ "--di-pane-inset": "var(--di-space-12)" } as CSSProperties}>
        <Loading {...args} />
        <DataTable caption="Readings">
          <TableHead>
            <TableColumn>Gauge</TableColumn>
            <TableColumn align="end">Level</TableColumn>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell>North weir</TableCell>
              <TableCell align="end">1.84 m</TableCell>
            </TableRow>
          </TableBody>
        </DataTable>
      </div>
    </Panel>
  ),
  play: async ({ canvasElement }) => {
    const status = within(canvasElement).getByRole("status", { name: "Loading earlier readings" });
    await expect(getComputedStyle(status).paddingLeft).toBe("12px");
  },
};

/**
 * A page change inside the shell: the bar stays, `RouteProgress` fills its
 * rule, and the page's shape holds the content's place until it arrives.
 */
export const PageInTheShell: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <Stack gap={24}>
      <AppShellBar>
        <span>Members</span>
        <AppShellBarEnd moreLabel="More">
          <Button variant="secondary" size="sm">
            Invite
          </Button>
        </AppShellBarEnd>
        <RouteProgress active={true} label="Loading the page" />
      </AppShellBar>
      <Loading shape="list" label="Loading members" rows={6} />
    </Stack>
  ),
};

/** One record: its facts, then a section of prose. */
export const Detail: Story = {
  args: { shape: "detail", label: "Loading the source" },
};

/** A form: labelled fields and the action that commits them. */
export const Form: Story = {
  args: { shape: "form", label: "Loading the settings" },
};

/** A tab of a page: the layout above already shows the header. */
export const InsideALayout: Story = {
  args: { shape: "form", label: "Loading the settings", heading: false },
};

/**
 * `rows`: a list whose title and search already stand. The first list waits, the second has arrived: the same rows
 * at the same height, and nothing of the page a second time.
 */
export const Rows: Story = {
  args: { shape: "rows", label: "Loading cases", rows: 3, delay: 0 },
  render: (args) => (
    <Stack gap={24}>
      <Panel title="Cases" heading={2}>
        <Loading {...args} />
      </Panel>
      <Panel title="Cases, arrived" heading={2}>
        <div data-testid="arrived">
          {["Outdated agent on srv-fs-02", "Expired certificate", "Login from an unknown network"].map((title) => (
            <RecordCard key={title} layout="row" heading={false} title={title} description="Reported on Monday.">
              <RecordStatus>
                <StatusPill tone="warn">open</StatusPill>
              </RecordStatus>
            </RecordCard>
          ))}
        </div>
      </Panel>
    </Stack>
  ),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const status = canvas.getByRole("status", { name: "Loading cases" });
    const rows = [...status.querySelectorAll<HTMLElement>(".di-loading-row")];
    await expect(rows).toHaveLength(args.rows ?? 0);
    await expect(status.querySelector(".di-loading-page-head, .di-loading-page-toolbar, .di-loading-table")).toBeNull();
    // Beside its state each record takes the height its row held; on a phone the state goes under the name.
    if (window.innerWidth < 600) return;
    const records = canvas.getByTestId("arrived").children;
    for (const [i, row] of rows.entries())
      await expect(
        Math.abs(row.getBoundingClientRect().height - records[i].getBoundingClientRect().height),
      ).toBeLessThanOrEqual(1);
  },
};

/** A table with a `TableIndex` column keeps the column's place. */
export const TableWithIndex: Story = {
  args: { shape: "table", label: "Loading the register", index: true, rows: 3 },
};

/** The application starting, before there is a shell to keep. */
export const App: Story = {
  parameters: { layout: "fullscreen" },
  args: { shape: "app", label: "Loading" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText("Loading")).toBeVisible());
  },
};

/** A long German label wraps under itself, beside the ring, never under it. */
export const German: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByRole("status")).toBeVisible());
  },
  render: () => (
    <Panel title="Manifest">
      <Loading label="Das Manifest der Quelle wird überprüft und mit dem Register abgeglichen" />
    </Panel>
  ),
};
