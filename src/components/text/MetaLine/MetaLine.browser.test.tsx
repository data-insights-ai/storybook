import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../styles/styles.css";
import { MetaLine } from "./MetaLine";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  root = undefined;
  document.body.replaceChildren();
});

function show(ui: ReactNode, width = 480) {
  if (!root) {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = `${width}px`;
    root = createRoot(host);
  }
  flushSync(() => root!.render(ui));
}

const one = (selector: string) => document.querySelector<HTMLElement>(selector)!;

test.each(["ltr", "rtl"] as const)("in %s the separator stands in the gap before its item", (dir) => {
  show(
    <div dir={dir}>
      <MetaLine items="14 sources · 1,842 entries" />
      <MetaLine items="vpn-gw-01 · srv-fs-02" separator="arrow" />
    </div>,
  );
  for (const line of document.querySelectorAll(".di-meta-line")) {
    const [first, second] = [...line.querySelectorAll(".di-meta-line-item")].map((item) =>
      item.getBoundingClientRect(),
    );
    const gap = dir === "ltr" ? second.left - first.right : first.left - second.right;
    const mark = getComputedStyle(line.querySelectorAll(".di-meta-line-item")[1], "::before");
    expect(parseFloat(mark.width)).toBeCloseTo(gap, 0);
    expect(parseFloat(dir === "ltr" ? mark.left : mark.right)).toBeCloseTo(-gap, 0);
  }
  const path = getComputedStyle(one(".is-path .di-meta-line-item:last-child"), "::before").content;
  expect(path).toContain(dir === "ltr" ? "→" : "←");
});
