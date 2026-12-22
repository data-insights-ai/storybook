// Types what `cdp()` returns.
import type {} from "@vitest/browser-playwright";
import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import { cdp } from "vitest/browser";
import "../../../../styles/styles.css";
import { DiffMark } from "./DiffMark";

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

test("in forced colours, which drop the washes, an addition still stands out", async () => {
  const media = (value: string) =>
    cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value }] });
  show(
    <p>
      Kept for{" "}
      <DiffMark change="added" label="Added">
        90 days
      </DiffMark>
    </p>,
  );
  expect(getComputedStyle(one("ins")).borderTopStyle).toBe("none");
  await media("active");
  expect(getComputedStyle(one("ins")).borderTopStyle).toBe("solid");
  await media("none");
});
