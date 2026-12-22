import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { Sparkline } from "./Sparkline";

let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

test("a quarter of daily values fills a narrow column, every bar still drawn", () => {
  const host = document.createElement("div");
  host.style.width = "300px";
  document.body.append(host);
  root = createRoot(host);
  const values = Array.from({ length: 90 }, (_, i) => i + 1);
  flushSync(() => root!.render(<Sparkline width="fill" label="Ninety days" values={values} />));
  const bars = [...host.querySelectorAll(".di-sparkline-bar")].map((bar) => bar.getBoundingClientRect());
  expect(Math.min(...bars.map((box) => box.width))).toBeGreaterThan(1);
  expect(bars.at(-1)!.right).toBeLessThanOrEqual(host.getBoundingClientRect().right + 0.5);
});
