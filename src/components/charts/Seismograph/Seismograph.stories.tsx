import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { Seismograph } from "./Seismograph";
import { Panel } from "../../layout/page/Panel";
import type { SeismographPoint } from "./seismographPulses";

const points: SeismographPoint[] = [
  { at: "2026-10-01", above: 14, below: 7, unknown: 1 },
  { at: "2026-10-02", above: 86, below: 10 },
  { at: "2026-10-03", above: 28, below: 0 },
  { at: "2026-10-04", above: 0, below: 0 },
  { at: "2026-10-05", above: 120, below: 8, unknown: 3 },
  { at: "2026-10-06", above: 4, below: 0 },
];

/** The day labels sit under the mirrored lower trace, never on the zero line it dips through. */
async function daysClearTheLowerTrace(canvasElement: HTMLElement) {
  await waitFor(() => expect(canvasElement.querySelector(".di-seismograph-tick")).not.toBeNull());
  const trace = canvasElement.querySelector('.recharts-line-curve[stroke="var(--color-below)"]')!;
  const bottom = trace.getBoundingClientRect().bottom;
  for (const label of canvasElement.querySelectorAll(".di-seismograph-tick")) {
    await expect(label.getBoundingClientRect().top).toBeGreaterThanOrEqual(bottom);
  }
}

/** WCAG contrast of two opaque `rgb()` colours. */
function contrast(a: string, b: string) {
  const luminance = (colour: string) => {
    const [r, g, b] = (colour.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
      const c = Number(v) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

const meta = {
  title: "Charts/Seismograph",
  tags: ["layer:block", "autodocs"],
  component: Seismograph,
  args: {
    label: "Records per day, by measured severity",
    aboveLabel: "Priority records",
    belowLabel: "Other records",
    unknownLabel: "Without a classification",
    note: "Each pulse is one day. Both traces share one count scale.",
    emptyLabel: "No records in this period.",
    selectionLabel: "Inspect a day",
    points,
    selectedAt: "",
    onSelect: fn(),
    formatX: (at: string) => day.format(new Date(at)),
  },
  argTypes: {
    points: { control: false },
    formatX: { control: false },
    formatTick: { control: false },
    formatValue: { control: false },
  },
  render: function Render(args) {
    const [selectedAt, setSelectedAt] = useState(args.selectedAt);
    return (
      <Panel title="Records per day" heading={2}>
        <Seismograph
          {...args}
          selectedAt={selectedAt}
          onSelect={
            args.onSelect
              ? (at) => {
                  setSelectedAt(at);
                  args.onSelect?.(at);
                }
              : undefined
          }
        />
      </Panel>
    );
  },
} satisfies Meta<typeof Seismograph>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => daysClearTheLowerTrace(canvasElement),
};

/** The scrubber under the chart is a slider: arrows, Page Up/Down, Home and End pick a day, read out with its counts. */
export const KeyboardSelection: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const scrubber = canvas.getByRole("slider", { name: "Inspect a day" });
    await expect(scrubber).toHaveAttribute("aria-valuetext", "Inspect a day");
    scrubber.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(args.onSelect).toHaveBeenLastCalledWith("2026-10-01");
    await userEvent.keyboard("{End}");
    await expect(args.onSelect).toHaveBeenLastCalledWith("2026-10-06");
    await userEvent.keyboard("{ArrowLeft}");
    await expect(args.onSelect).toHaveBeenLastCalledWith("2026-10-05");
    await waitFor(() =>
      expect(scrubber).toHaveAttribute(
        "aria-valuetext",
        "5 Oct: Priority records 120, Other records 8, Without a classification 3",
      ),
    );
    await expect(scrubber).toHaveAttribute("aria-valuenow", "4");
  },
};

export const Selected: Story = { args: { selectedAt: "2026-10-02" } };

/** Without `onSelect` the chart only reads: no scrubber. */
export const ReadOnly: Story = {
  args: { onSelect: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("slider")).toBeNull();
  },
};

export const SquareRootScale: Story = { args: { scale: "sqrt" } };

/** Symmetric log: a loud day does not flatten the quiet ones, and zero stays on the line. */
export const LogarithmicScale: Story = {
  args: {
    scale: "log",
    points: points.map((p, i) => (i === 4 ? { ...p, above: 12_000 } : p)),
  },
  play: async ({ canvasElement }) => daysClearTheLowerTrace(canvasElement),
};

export const Medium: Story = { args: { height: "md" } };

/** A product's signature chart on its hero: `data-brand` on the region draws the priority trace in the seal's gold and the selected day in the text's ink. */
export const Brand: Story = {
  args: { selectedAt: "2026-10-02" },
  render: (args) => (
    <div data-brand>
      <Panel surface="hero" title="Records per day" heading={2}>
        <Seismograph {...args} />
      </Panel>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const hero = within(canvasElement).getByRole("region", { name: "Records per day" });
    const style = getComputedStyle(hero);
    await expect(style.getPropertyValue("--di-chart-series")).toBe(style.getPropertyValue("--di-seal-ink"));
    const highlight = style.getPropertyValue("--di-chart-highlight");
    await expect(highlight).toBe(style.getPropertyValue("--di-text"));
    for (const series of ["--di-chart-series", "--di-chart-compare", "--di-chart-muted-strong"]) {
      await expect(highlight).not.toBe(style.getPropertyValue(series));
    }
    const thumb = canvasElement.querySelector(".di-seismograph-thumb")!;
    await expect(contrast(getComputedStyle(thumb).backgroundColor, style.backgroundColor)).toBeGreaterThanOrEqual(3);
  },
};

export const Phone: Story = {
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone", isRotated: false } },
  play: async ({ canvasElement }) => daysClearTheLowerTrace(canvasElement),
};

const hour = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

/** Shorter periods are labelled where a day starts, or at a round hour between; `formatTick` shortens the label to that. */
export const Hourly: Story = {
  args: {
    points: Array.from({ length: 96 }, (_, i) => ({
      at: new Date(Date.UTC(2026, 9, 1, 17 + i)).toISOString(),
      above: 4 + ((i * 7) % 11),
      below: (i * 5) % 7,
    })),
    formatX: (at: string) => `${day.format(new Date(at))}, ${hour.format(new Date(at))}`,
    formatTick: (at: string) => (at.includes("T00:00") ? day : hour).format(new Date(at)),
    selectionLabel: "Inspect an hour",
  },
  play: async ({ canvasElement }) => {
    await daysClearTheLowerTrace(canvasElement);
    await waitFor(() => expect(canvasElement.querySelector(".di-seismograph-tick")).toHaveTextContent("2 Oct"));
  },
};

export const SingleDay: Story = { args: { points: [points[0]] } };

export const Empty: Story = {
  args: { points: [] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("No records in this period.")).toBeVisible();
  },
};
