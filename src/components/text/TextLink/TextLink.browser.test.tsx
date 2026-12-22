import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../styles/styles.css";
import { TextLink } from "./TextLink";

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

test("a short id stays on one line, a hash breaks inside its place", () => {
  const link = (id: string) => (
    <p>
      Record{" "}
      <TextLink mono href="#record">
        {id}
      </TextLink>
    </p>
  );
  show(link("REG-0148-2026-10"), 100);
  expect(one("a").getClientRects()).toHaveLength(1);
  show(link("a4f9c21e".repeat(8)), 100);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth);
  expect(one("a").getBoundingClientRect().right).toBeLessThanOrEqual(one("p").getBoundingClientRect().right + 1);
});
