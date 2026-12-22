import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../styles/styles.css";
import { Fact, FactList } from "./FactList";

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

test("in the grid a machine's value keeps the code face and breaks inside its cell", () => {
  show(
    <FactList layout="grid">
      <Fact label="Manifest" mono>
        {"a4f9c21e".repeat(8)}
      </Fact>
      <Fact label="Address">https://hooks.data-insights.ai/{"events".repeat(10)}</Fact>
    </FactList>,
    320,
  );
  expect(getComputedStyle(one(".di-fact-mono")).fontFamily).toContain("Mono");
  for (const value of document.querySelectorAll<HTMLElement>(".di-fact-value"))
    expect(value.scrollWidth, value.textContent!).toBeLessThanOrEqual(value.clientWidth);
});
