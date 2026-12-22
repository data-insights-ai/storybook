import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { Line, LineChart } from "recharts";
import "../../../styles/styles.css";
import { Chart, ChartTooltip } from "./Chart";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

test("a tooltip put away by touch comes back for a mouse", async () => {
  const host = document.createElement("div");
  host.style.width = "800px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <Chart label="Trend" config={{ value: { label: "Value", color: "var(--di-chart-series)" } }}>
        <LineChart data={[{ value: 1 }, { value: 3 }, { value: 2 }]}>
          <ChartTooltip />
          <Line dataKey="value" isAnimationActive={false} />
        </LineChart>
      </Chart>,
    ),
  );
  await expect.poll(() => host.querySelector(".recharts-line-curve")).not.toBeNull();
  const plot = host.querySelector(".recharts-wrapper")!;
  const box = plot.getBoundingClientRect();
  const at = { bubbles: true, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
  const hover = () => {
    host.querySelector(".di-chart")!.dispatchEvent(new PointerEvent("pointerenter", { ...at, pointerType: "mouse" }));
    plot.dispatchEvent(new MouseEvent("mouseover", at));
    plot.dispatchEvent(new MouseEvent("mousemove", at));
  };
  hover();
  await expect.poll(() => host.querySelector(".di-chart-tip")).not.toBeNull();
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  await expect.poll(() => host.querySelector(".di-chart-tip")).toBeNull();
  hover();
  await expect.poll(() => host.querySelector(".di-chart-tip")).not.toBeNull();
});
