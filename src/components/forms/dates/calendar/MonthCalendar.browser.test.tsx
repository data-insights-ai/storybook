import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { DateField } from "../DateField";
import { DateRangePicker } from "../DateRangePicker";
import type { DateRangeValue } from "../dateRange";

let root: Root | undefined;

afterEach(async () => {
  root?.unmount();
  document.body.replaceChildren();
  document.documentElement.removeAttribute("dir");
  await page.viewport(1280, 900);
});

function show(node: ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
}

function Day({ start = "", min, max }: { start?: string; min?: string; max?: string }) {
  const [value, setValue] = useState(start);
  return <DateField id="day" label="Day" value={value} onChange={setValue} min={min} max={max} />;
}

let applied: DateRangeValue | undefined;
function Range({ start = {}, zone = "UTC", locale }: { start?: DateRangeValue; zone?: string; locale?: string }) {
  const [value, setValue] = useState(start);
  const change = (next: DateRangeValue) => {
    applied = next;
    setValue(next);
  };
  return <DateRangePicker id="p" label="Period" value={value} onChange={change} timeZone={zone} locale={locale} />;
}

const openDay = () => userEvent.click(page.getByRole("button", { name: "Choose a date" }));
const openRange = () => userEvent.click(page.getByRole("button", { name: /^Period:/ }));
const heading = () => document.querySelector(".di-calendar-live")?.textContent;
const grid = () => document.querySelector('[role="grid"]')?.getAttribute("aria-label");
const focused = () => document.activeElement?.getAttribute("aria-label");
const trigger = () => document.querySelector("#p")!.textContent!;
const october = { from: "2026-10-01T00:00:00.000Z", to: "2026-10-16T00:00:00.000Z" };

test.each([
  ["max", "2010-12-31", "December 2010", "November 2010"],
  ["min", "2090-03-10", "March 2090", "April 2090"],
])("with today beyond %s the calendar opens on the nearest month and says so", async (bound, day, first, next) => {
  show(<Day {...{ [bound]: day }} />);
  await openDay();
  await expect.poll(grid).toBe(first);
  expect(heading()).toBe(first);
  expect(document.querySelector<HTMLSelectElement>('[aria-label="Year"]')!.value).toBe(day.slice(0, 4));
  await userEvent.click(page.getByRole("button", { name: bound === "max" ? "Previous month" : "Next month" }));
  await expect.poll(grid).toBe(next);
});

test("Page Up and Page Down stop on the first and last day that can be chosen", async () => {
  show(<Day start="2026-11-10" min="2026-10-12" max="2026-12-05" />);
  await openDay();
  await expect.poll(focused).toMatch(/10 November 2026/);
  await userEvent.keyboard("{PageUp}");
  await expect.poll(focused).toMatch(/12 October 2026/);
  await userEvent.keyboard("{PageDown}");
  await expect.poll(focused).toMatch(/12 November 2026/);
  await userEvent.keyboard("{PageDown}");
  await expect.poll(focused).toMatch(/5 December 2026/);
  await userEvent.keyboard("{ArrowLeft}");
  await expect.poll(focused).toMatch(/4 December 2026/);
  await userEvent.keyboard("{Shift>}{PageUp}{/Shift}");
  await expect.poll(focused).toMatch(/12 October 2026/);
});

test("a year below 100 opens its own month", async () => {
  show(<Day start="0026-02-12" />);
  await openDay();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.querySelector('[role="grid"]')).toBeNull();
  expect(document.querySelector('[data-type="year"]')!.textContent).toBe("26");
});

test("right to left, the left arrow goes to the day on the left", async () => {
  document.documentElement.dir = "rtl";
  show(<Day start="2026-10-14" />);
  await openDay();
  await expect.poll(focused).toMatch(/14 October 2026/);
  const left = document.activeElement!.getBoundingClientRect().left;
  await userEvent.keyboard("{ArrowLeft}");
  await expect.poll(focused).not.toMatch(/14 October 2026/);
  expect(document.activeElement!.getBoundingClientRect().left).toBeLessThan(left);
});

test("Apply waits for the last day; a typed day drops the half-picked range", async () => {
  show(<Range start={october} />);
  await openRange();
  const apply = page.getByRole("button", { name: "Apply" });
  await expect.element(apply).toBeEnabled();
  await userEvent.click(page.getByRole("button", { name: /20 October 2026/ }));
  await expect.element(apply).toBeDisabled();
  await userEvent.click(page.getByRole("button", { name: /22 October 2026/ }));
  await expect.element(apply).toBeEnabled();
  await userEvent.click(page.getByRole("button", { name: /25 October 2026/ }));
  await expect.element(apply).toBeDisabled();
  document.querySelector<HTMLElement>('#p-from-date [role="spinbutton"]')!.focus();
  await userEvent.keyboard("21");
  await userEvent.click(apply);
  expect(applied).toEqual({ from: "2026-10-21T00:00:00.000Z", to: "2026-10-23T00:00:00.000Z" });
});

test.each([
  [768, 1],
  [1280, 2],
])("at %ipx the popover shows %i month(s) and nothing runs out of it", async (width, months) => {
  await page.viewport(width, 900);
  show(<Range />);
  await openRange();
  await expect.poll(() => document.querySelectorAll('[role="grid"]').length).toBe(months);
  const popup = document.querySelector(".di-date-range-popover")!;
  expect(popup.scrollWidth).toBeLessThanOrEqual(popup.clientWidth);
});

test("a day that starts at one o'clock is still a whole day", async () => {
  // In Cairo 24 April 2026 begins at 01:00, when summer time does.
  show(<Range zone="Africa/Cairo" start={{ from: "2026-04-19T22:00:00.000Z", to: "2026-04-23T22:00:00.000Z" }} />);
  expect(trigger()).toMatch(/20\D+23 Apr 2026$/);
  await openRange();
  await expect.element(page.getByLabelText("Set times")).not.toBeChecked();
});

test("an end that is not an instant reads as open", async () => {
  show(<Range zone="Europe/Vienna" start={{ from: "2026-09-30T22:00:00.000Z", to: "garbage" }} />);
  expect(trigger()).toBe("1 Oct 2026 –");
  await openRange();
  await expect.element(page.getByRole("listbox")).toBeVisible();
});

test("a range open on one side says its time, or its last whole day", () => {
  show(<Range start={{ from: "2026-10-01T09:30:00.000Z" }} />);
  expect(trigger()).toMatch(/^1 Oct 2026.*09:30 –$/);
  root!.unmount();
  show(<Range start={{ to: october.to }} />);
  expect(trigger()).toBe("– 15 Oct 2026");
});

test("the control counts years as its calendar does", () => {
  show(<Range start={october} locale="th-TH" />);
  expect(trigger()).toMatch(/2026/);
});
