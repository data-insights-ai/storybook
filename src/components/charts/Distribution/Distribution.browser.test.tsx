import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { Distribution } from "./Distribution";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

test.each([
  [100 / 3, 33],
  [0 / 0, 0],
])("a share of %s is one rounded number for the eye and the ear", (percent, shown) => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(<Distribution rows={[{ label: "Feed", value: "7", percent }]} totalLabel="Total" totalValue="21" />),
  );
  const meter = host.querySelector("[role=meter]")!;
  expect(meter.getAttribute("aria-valuetext")).toBe(`7, ${shown}%`);
  expect(meter.getAttribute("aria-valuenow")).toBe(String(shown));
  const fill = host.querySelector(".di-level-fill")!.getBoundingClientRect().width;
  expect(fill / meter.getBoundingClientRect().width).toBeCloseTo(shown / 100, 2);
});
