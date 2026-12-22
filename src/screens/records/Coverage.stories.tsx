import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { CoverageScreen } from "./Coverage";

const meta = {
  title: "Patterns/Coverage",
  tags: ["layer:screen", "!autodocs"],
  component: CoverageScreen,
  parameters: { layout: "fullscreen" },
  args: { state: "ready" },
} satisfies Meta<typeof CoverageScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The tables that stopped arriving come first, filtered by default, with
 * what each one leaves blind; the strip says what that costs in rules.
 */
export const Sources: Story = {
  name: "Tables",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 1, name: "Coverage" })).toBeVisible();
    await expect(canvas.getAllByRole("row")).toHaveLength(4);
    const doc = canvasElement.ownerDocument;
    await expect(doc.documentElement.scrollWidth).toBeLessThanOrEqual(doc.documentElement.clientWidth);
  },
};

/** The filter removed: every table, the arriving ones after the gaps. On a phone the filter is in the sheet. */
export const AllTables: Story = {
  name: "All tables",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inBar = canvas.queryByRole("button", { name: "Not arriving (3)" });
    if (inBar) {
      await expect(inBar).toHaveAttribute("aria-pressed", "true");
      await userEvent.click(inBar);
      await expect(inBar).toHaveFocus();
      await expect(inBar).toHaveAttribute("aria-pressed", "false");
    } else {
      await userEvent.click(canvas.getByRole("button", { name: "Filters, 1 set" }));
      const sheet = within(await within(document.body).findByRole("dialog", { name: "Filters" }));
      await userEvent.click(sheet.getByRole("button", { name: "Not arriving (3)" }));
      await userEvent.click(sheet.getByRole("button", { name: "Done" }));
    }
    await waitFor(() => expect(canvas.getAllByRole("row")).toHaveLength(13));
  },
};

/** A search that finds nothing says so in place of the rows, with the way back. */
export const NoMatch: Story = {
  name: "No match",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("searchbox", { name: "Search tables" }), "kerberos");
    await waitFor(() => expect(canvas.getByText(/No table matches/)).toBeVisible());
  },
};

/** The tables are on their way: the table's shape holds the space. */
export const Loading: Story = {
  args: { state: "loading" },
  play: async ({ canvasElement }) => {
    const status = await within(canvasElement).findByRole("status", { name: "Loading the tables" });
    const frame = status.closest(".di-loading-table")!;
    await expect(within(frame as HTMLElement).getByRole("search")).toBeVisible();
    await expect(canvasElement.querySelectorAll(".di-loading-table")).toHaveLength(1);
  },
};
