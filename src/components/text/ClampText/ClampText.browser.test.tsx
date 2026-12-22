import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import { userEvent } from "vitest/browser";
import "../../../styles/styles.css";
import { ClampText } from "./ClampText";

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

test("a link in the hidden part opens the passage when the focus reaches it", async () => {
  show(
    <ClampText lines={2} moreLabel="Show more" lessLabel="Show less">
      <p>{"The host was paused after three failed deliveries. ".repeat(12)}</p>
      <p>
        <a href="#log">Delivery log</a>
      </p>
    </ClampText>,
  );
  await userEvent.tab();
  expect(document.activeElement).toBe(one("a"));
  await expect.poll(() => document.querySelector(".is-clamped")).toBeNull();
  expect(one(".di-clamp-text").scrollTop).toBe(0);
  expect(one("button").textContent).toBe("Show less");
});
