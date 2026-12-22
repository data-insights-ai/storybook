import { afterEach, expect, test } from "vitest";
import type { ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { Badge } from "../Badge";
import { Tag } from "../Tag";
import { LevelMeter } from "./LevelMeter";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function show(node: ReactNode, width = "480px") {
  const host = document.createElement("div");
  host.style.width = width;
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
  return host;
}

const lit = (host: HTMLElement) => [...host.querySelectorAll(".di-level-seg.is-on")];

test.each([
  [0, 0],
  [NaN, 100],
])("%s of %s draws an empty bar and announces a number", (value, max) => {
  const host = show(<LevelMeter label="Seats" value={value} max={max} segments="continuous" />);
  expect(host.querySelector(".di-level-fill")!.getBoundingClientRect().width).toBe(0);
  expect(host.querySelector("[role=meter]")!.getAttribute("aria-valuenow")).toBe("0");
});

test.each([
  [49, ""],
  [50, "is-warn"],
  [74, "is-warn"],
  [75, "is-danger"],
])("a reading of %s ends in its zone, counted or continuous", (value, zone) => {
  const host = show(
    <>
      <LevelMeter label="Counted" value={value} />
      <LevelMeter label="Continuous" value={value} segments="continuous" />
    </>,
  );
  const last = lit(host).at(-1)!;
  const fill = host.querySelector(".di-level-fill")!;
  for (const end of [last, fill])
    expect(["is-warn", "is-danger"].filter((name) => end.classList.contains(name)).join(" ")).toBe(zone);
});

test("a little is not nothing and almost all is not all", () => {
  expect(lit(show(<LevelMeter label="Little" value={1} />))).toHaveLength(1);
  root!.unmount();
  expect(lit(show(<LevelMeter label="Almost" value={99} />))).toHaveLength(29);
  root!.unmount();
  expect(lit(show(<LevelMeter label="All" value={100} />))).toHaveLength(30);
});

test("the announced value stays on its scale", () => {
  const host = show(<LevelMeter label="Seats" value={120} />);
  expect(host.querySelector("[role=meter]")!.getAttribute("aria-valuenow")).toBe("100");
});

test("a set tag a model proposed keeps the selection look", () => {
  const host = show(
    <>
      <Tag pressed>Set</Tag>
      <Tag pressed inferred>
        Proposed
      </Tag>
    </>,
  );
  const [set, proposed] = [...host.querySelectorAll(".di-tag")].map((tag) => getComputedStyle(tag));
  expect(proposed!.backgroundColor).toBe(set!.backgroundColor);
  expect(proposed!.borderColor).toBe(set!.borderColor);
});

test("a pill grows with text set twice as large", () => {
  document.documentElement.style.fontSize = "200%";
  const pill = show(<Badge track="prose">Beta</Badge>).querySelector(".di-badge")!;
  const text = parseFloat(getComputedStyle(pill).fontSize);
  const height = pill.getBoundingClientRect().height;
  document.documentElement.style.fontSize = "";
  expect(height).toBeGreaterThanOrEqual(text);
});
