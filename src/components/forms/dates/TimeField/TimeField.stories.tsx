import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { onPanel } from "../../../../../.storybook/onPanel";
import { expect, fn, userEvent, within } from "storybook/test";
import { TimeField } from "./TimeField";
import { Grid } from "../../../layout/arrange/Grid";

const meta = {
  title: "Forms/Dates/TimeField",
  component: TimeField,
  decorators: [onPanel("Daily digest")],
  tags: ["layer:form", "autodocs"],
  args: {
    id: "send-at",
    label: "Send at",
    value: "08:00",
    locale: "en-GB",
    hint: "",
    hintTone: "neutral",
    labelTrack: "record",
    hideLabel: false,
    disabled: false,
    readOnly: false,
    required: false,
    onChange: fn(),
  },
  argTypes: {
    hintTone: { control: "radio", options: ["neutral", "warn", "sealed", "error"] },
    labelTrack: { control: "radio", options: ["record", "prose"] },
    children: { control: false },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ maxWidth: "240px" }}>
        <TimeField
          {...args}
          value={value}
          onChange={(next) => {
            args.onChange(next);
            setValue(next);
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof TimeField>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Hours and minutes, typed or stepped with the arrows; the value is `HH:MM`. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getAllByRole("spinbutton")[0]);
    await userEvent.keyboard("{ArrowUp}");
    await expect(args.onChange).toHaveBeenLastCalledWith("09:00");
  },
};

export const Empty: Story = { args: { value: "" } };

/** US English counts in 12 hours; the value stays in 24. */
export const TwelveHours: Story = { args: { locale: "en-US", value: "18:30" } };

export const WithHint: Story = { args: { hint: "In Europe/Vienna." } };

export const WithError: Story = {
  args: { value: "05:30", hint: "Reports go out between 06:00 and 22:00.", hintTone: "error" },
};

export const Disabled: Story = { args: { disabled: true } };

/** A time to read, not to change: the read-only tone without a frame, in full ink; disabled sinks a step further and greys it. */
export const ReadOnly: Story = {
  render: function Render(args) {
    return (
      <div style={{ display: "grid", gap: "var(--di-rhythm-field)", maxWidth: "240px" }}>
        <TimeField {...args} id="sent-at" label="Sent at" value="08:00" readOnly />
        <TimeField {...args} id="paused-at" label="Paused at" value="08:00" disabled />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const [readOnly, disabled] = within(canvasElement).getAllByRole("group");
    await expect(getComputedStyle(disabled).borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
    await expect(getComputedStyle(readOnly).borderTopColor).toBe("rgba(0, 0, 0, 0)");
    await expect(getComputedStyle(readOnly).color).not.toBe(getComputedStyle(disabled).color);
  },
};

/** A long German label wraps above the control; the control keeps its width. */
export const German: Story = {
  args: {
    locale: "de-DE",
    label: "Tägliche Zusammenfassung versenden um",
    value: "07:30",
    required: true,
    hint: "In der Zeitzone Europe/Berlin.",
  },
};

/** A window from one time to another, the way quiet hours are set. */
export const Window: Story = {
  render: function Render(args) {
    const [start, setStart] = useState("22:00");
    const [end, setEnd] = useState("07:00");
    return (
      <div style={{ maxWidth: "400px" }}>
        <Grid min="160px">
          <TimeField {...args} id="quiet-from" label="From" value={start} onChange={setStart} />
          <TimeField
            {...args}
            id="quiet-until"
            label="Until"
            value={end}
            hint={end <= start ? "Runs past midnight." : ""}
            onChange={setEnd}
          />
        </Grid>
      </div>
    );
  },
};

/**
 * Each segment is a target of at least 24×24px (WCAG 2.2 SC 2.5.8), in every density and in 12 hours, where
 * AM or PM is the narrowest. Axe runs its `target-size` rule on this story.
 */
export const SegmentTargets: Story = {
  args: { locale: "en-US", value: "18:30" },
  parameters: { a11y: { config: { rules: [{ id: "target-size", enabled: true }] } } },
  render: function Render(args) {
    return (
      <div style={{ display: "grid", gap: "var(--di-rhythm-field)", maxWidth: "240px" }}>
        <TimeField {...args} id="comfortable-at" label="Comfortable" />
        <div data-density="compact">
          <TimeField {...args} id="compact-at" label="Compact" />
        </div>
        <div data-density="compact">
          <TimeField {...args} id="compact-24-at" label="Compact, 24 hours" locale="en-GB" />
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const segments = within(canvasElement).getAllByRole("spinbutton");
    await expect(segments).toHaveLength(8);
    for (const segment of segments) {
      const box = segment.getBoundingClientRect();
      await expect(box.width).toBeGreaterThanOrEqual(24);
      await expect(box.height).toBeGreaterThanOrEqual(24);
    }
  },
};

/** Keyboard only: Tab walks the hours and minutes, arrows wrap at the ends, digits type a time. */
export const KeyboardSegments: Story = {
  args: { value: "00:59" },
  play: async ({ canvasElement, args }) => {
    const [hour, minute] = within(canvasElement).getAllByRole("spinbutton");
    await userEvent.tab();
    await expect(hour).toHaveFocus();
    await userEvent.tab();
    await expect(minute).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(args.onChange).toHaveBeenLastCalledWith("00:00");
    await userEvent.keyboard("{ArrowLeft}");
    await expect(hour).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(args.onChange).toHaveBeenLastCalledWith("23:00");
    await userEvent.keyboard("0930");
    await expect(args.onChange).toHaveBeenLastCalledWith("09:30");
  },
};

/** In 12 hours a third segment holds AM or PM; typing P moves the time past noon. */
export const KeyboardTwelveHours: Story = {
  args: { locale: "en-US", value: "06:30" },
  play: async ({ canvasElement, args }) => {
    const segments = within(canvasElement).getAllByRole("spinbutton");
    await expect(segments).toHaveLength(3);
    await expect(segments[0]).toHaveAttribute("aria-valuetext", expect.stringMatching(/6/));
    await userEvent.click(segments[2]);
    await userEvent.keyboard("p");
    await expect(args.onChange).toHaveBeenLastCalledWith("18:30");
    await userEvent.keyboard("{ArrowUp}");
    await expect(args.onChange).toHaveBeenLastCalledWith("06:30");
  },
};

/** German counts in 24 hours and names the segments in German. */
export const KeyboardGerman: Story = {
  args: { locale: "de-DE", label: "Senden um", value: "" },
  play: async ({ canvasElement, args }) => {
    const segments = within(canvasElement).getAllByRole("spinbutton");
    await expect(segments).toHaveLength(2);
    await expect(segments[0]).toHaveAccessibleName(/^Stunde/);
    await expect(segments[1]).toHaveAccessibleName(/^Minute/);
    await userEvent.click(segments[0]);
    await userEvent.keyboard("1745");
    await expect(args.onChange).toHaveBeenLastCalledWith("17:45");
  },
};
