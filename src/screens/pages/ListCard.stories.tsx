import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { ListCardScreen } from "./ListCard";

const meta = {
  title: "Patterns/List on a card",
  tags: ["layer:screen", "!autodocs"],
  component: ListCardScreen,
  parameters: { layout: "fullscreen" },
  args: { state: "ready" },
} satisfies Meta<typeof ListCardScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

const panelOf = (canvasElement: HTMLElement) => canvasElement.querySelector<HTMLElement>(".di-panel")!;

/** A wait shows after its delay; the checks measure it shown. */
async function shownStatus(canvasElement: HTMLElement, name: string) {
  const status = canvasElement.querySelector<HTMLElement>(`[role="status"][aria-label="${name}"]`)!;
  await waitFor(() => expect(status).toHaveAttribute("data-shown", "true"));
  await Promise.all(status.getAnimations().map((animation) => animation.finished));
  return status;
}

/** Nothing inside the card paints a band or a frame of its own: what is not the card's ground is transparent. */
async function noBand(canvasElement: HTMLElement, selector: string) {
  for (const part of canvasElement.querySelectorAll<HTMLElement>(selector)) {
    await expect(getComputedStyle(part).backgroundColor, part.className).toBe("rgba(0, 0, 0, 0)");
    await expect(getComputedStyle(part).borderTopStyle, part.className).toBe("none");
  }
}

/**
 * The title and its one action, the filter bar on the card's ground with the search, one filter and an
 * action at its end, then the rows: each the density's row height at least, 44px on a touch screen.
 */
export const ListOnACard: Story = {
  name: "List on a card",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const panel = panelOf(canvasElement);
    await expect(canvas.getByRole("heading", { level: 2, name: "Cases" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "New case" })).toBeVisible();
    const bar = canvas.getByRole("search", { name: "Filter cases" });
    await expect(panel.contains(bar)).toBe(true);
    await noBand(canvasElement, ".di-filter-bar, .di-filter-bar > *");
    const row = parseFloat(getComputedStyle(panel).getPropertyValue("--di-row-h"));
    const rows = canvasElement.querySelectorAll<HTMLElement>(".di-record-row");
    await expect(rows).toHaveLength(4);
    for (const record of rows) await expect(record.getBoundingClientRect().height).toBeGreaterThanOrEqual(row - 0.5);
    const doc = canvasElement.ownerDocument;
    await expect(doc.documentElement.scrollWidth).toBeLessThanOrEqual(doc.documentElement.clientWidth);
  },
};

/** Nothing to show: the empty state stands in the rows' place, inside the card, centred, with one way out. */
export const Empty: Story = {
  args: { state: "empty" },
  play: async ({ canvasElement }) => {
    const empty = canvasElement.querySelector<HTMLElement>(".di-empty-state")!;
    await expect(panelOf(canvasElement).contains(empty)).toBe(true);
    await noBand(canvasElement, ".di-empty-state");
    await expect(within(empty).getByRole("button", { name: "New case" })).toBeVisible();
  },
};

/** A search that matches nothing says so, not that there are no cases, and leads back to the list. */
export const NoMatch: Story = {
  name: "No match",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("searchbox", { name: "Search cases" }), "zander");
    await expect(canvas.getByRole("status")).toHaveTextContent("No case matches");
    await userEvent.click(canvas.getByRole("button", { name: "Clear filters" }));
    await expect(canvasElement.querySelectorAll(".di-record-row")).toHaveLength(4);
  },
};

/** The first load: the rows' shape in their place, inside the card, under the filter bar. */
export const Loading: Story = {
  args: { state: "loading" },
  play: async ({ canvasElement }) => {
    const loading = await shownStatus(canvasElement, "Loading cases");
    await expect(panelOf(canvasElement).contains(loading)).toBe(true);
    // The card already shows its title and its search: the skeleton draws rows and neither of them again.
    await expect(loading.querySelectorAll(".di-loading-row")).toHaveLength(4);
    await expect(loading.querySelector(".is-title, .is-search")).toBeNull();
  },
};

/** The next page on its way: the rows stay, and one quiet line says so at their end, inside the card. */
export const LoadingMore: Story = {
  name: "Loading more",
  args: { state: "more" },
  play: async ({ canvasElement }) => {
    const more = await shownStatus(canvasElement, "Loading more cases");
    const rows = canvasElement.querySelectorAll<HTMLElement>(".di-record-row");
    await expect(panelOf(canvasElement).contains(more)).toBe(true);
    await expect(more.getBoundingClientRect().top).toBeGreaterThan(
      rows[rows.length - 1].getBoundingClientRect().bottom,
    );
  },
};
