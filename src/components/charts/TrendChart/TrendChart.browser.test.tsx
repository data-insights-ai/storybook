import { afterEach, expect, test } from "vitest";
import type { ComponentProps } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { TrendChart } from "./TrendChart";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

async function show(props: Partial<ComponentProps<typeof TrendChart>>) {
  const host = document.createElement("div");
  host.style.width = "800px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(<TrendChart label="Trend" data={[]} series={[{ key: "value", label: "Value" }]} {...props} />),
  );
  await expect.poll(() => host.querySelector(".recharts-line-curve, .recharts-bar-rectangle path")).not.toBeNull();
  return host;
}

const months = ["2026-01", "2026-02", "2026-03", "2026-04"];
const counts = months.map((at, i) => ({ at, value: i + 3 }));
const middle = (el: Element) => {
  const box = el.getBoundingClientRect();
  return box.left + box.width / 2;
};
const axis = (host: HTMLElement) =>
  [...host.querySelectorAll(".recharts-yAxis-tick-labels .recharts-cartesian-axis-tick-value")].map((tick) =>
    Number(tick.textContent),
  );

test("a marker outside the data leaves the other markers their labels", async () => {
  const host = await show({
    data: counts,
    markers: [
      { at: "2026-03", label: "Renewal" },
      { at: "2027-01", label: "Later" },
    ],
  });
  await expect
    .poll(() => [...host.querySelectorAll(".di-trend-marker")].map((l) => l.textContent))
    .toEqual(["Renewal"]);
});

test("over bars a marker's label is centred on its rule", async () => {
  const host = await show({
    data: counts,
    series: [{ key: "value", label: "Value", kind: "bar" }],
    markers: [{ at: "2026-03", label: "Renewal" }],
  });
  await expect.poll(() => host.querySelector(".di-trend-marker")).not.toBeNull();
  const rule = host.querySelector(".recharts-reference-line line")!;
  expect(Math.abs(middle(host.querySelector(".di-trend-marker")!) - middle(rule))).toBeLessThan(1);
});

test("shares keep decimals on the axis, counts do not", async () => {
  const shares = await show({ data: months.map((at, i) => ({ at, value: 0.01 * i })) });
  expect(axis(shares).length).toBeGreaterThan(2);
  expect(Math.max(...axis(shares))).toBeLessThan(0.1);
  root!.unmount();
  const whole = await show({ data: months.map((at, i) => ({ at, value: i % 2 })) });
  expect(axis(whole).every(Number.isInteger)).toBe(true);
});

test.each(["value", "größe", "p95 ms", "cpu.load"])("the series %s is drawn in its colour", async (key) => {
  const host = await show({ data: months.map((at, i) => ({ at, [key]: i + 3 })), series: [{ key, label: key }] });
  const ink = document.createElement("i");
  ink.style.color = "var(--di-chart-series)";
  host.append(ink);
  expect(getComputedStyle(host.querySelector(".recharts-line-curve")!).stroke).toBe(getComputedStyle(ink).color);
});

test("a projected bar is outlined, a measured one filled", async () => {
  const host = await show({
    data: months.map((at, i) => ({ at, value: i < 2 ? 4 : null, plan: i < 2 ? null : 5 })),
    series: [
      { key: "value", label: "Measured", kind: "bar" },
      { key: "plan", label: "Projected", kind: "bar", dashed: true },
    ],
  });
  const [measured, projected] = [...host.querySelectorAll(".recharts-bar")].map((bar) =>
    getComputedStyle(bar.querySelector(".recharts-bar-rectangle path")!),
  );
  expect(measured!.strokeDasharray).toBe("none");
  expect(projected!.strokeDasharray).not.toBe("none");
  expect(Number(projected!.fillOpacity)).toBeLessThan(0.5);
});
