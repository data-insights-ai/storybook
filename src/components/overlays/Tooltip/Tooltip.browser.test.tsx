import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../styles/styles.css";
import { Dialog } from "../Dialog";
import { TooltipTarget } from "../TooltipTarget";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function show(node: ReactNode) {
  const host = document.createElement("div");
  host.style.padding = "80px 40px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
}

const bubble = async (text: string) => {
  await userEvent.hover(page.getByText(text));
  await expect.poll(() => document.querySelector(".di-tooltip")).not.toBeNull();
  const tip = document.querySelector<HTMLElement>(".di-tooltip")!;
  await expect.poll(() => tip.getAnimations().length + Number(getComputedStyle(tip).opacity !== "1")).toBe(0);
  return tip;
};

test.each(["center", "side"] as const)("in a %s dialog it is seen over the dialog", async (placement) => {
  await page.viewport(1280, 800);
  show(
    <Dialog open title="Record" placement={placement} onClose={() => {}}>
      <p>
        Sealed under <TooltipTarget text="RFC 3161" label="Trusted timestamp protocol" />.
      </p>
    </Dialog>,
  );
  const tip = await bubble("RFC 3161");
  const box = tip.getBoundingClientRect();
  // The bubble lets the pointer through; for the question of what lies on top it takes it.
  tip.style.pointerEvents = "auto";
  tip.parentElement!.style.pointerEvents = "auto";
  const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  expect(tip.contains(top)).toBe(true);
});

test("a long label wraps inside the window", async () => {
  await page.viewport(320, 600);
  show(<TooltipTarget text="MFA" label="Mehrstufige Authentifizierung mit einem zweiten Faktor beim Anmelden" />);
  const box = (await bubble("MFA")).getBoundingClientRect();
  expect(box.left).toBeGreaterThanOrEqual(0);
  expect(box.right).toBeLessThanOrEqual(320);
  expect(box.height).toBeGreaterThan(28);
});
