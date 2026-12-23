import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../styles/styles.css";
import { PlanCard, PlanFeature, PlanGrid } from "./PlanGrid";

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

const top = (selector: string) => one(selector).getBoundingClientRect().top;
const bottom = (selector: string) => one(selector).getBoundingClientRect().bottom;

test("a slot no card fills takes no room, and rows of cards keep their distance", () => {
  show(
    <PlanGrid label="Plans">
      <PlanCard name="Team" price="€49" />
      <PlanCard name="Business" price="€99" note="Billed yearly." />
    </PlanGrid>,
  );
  const [first, second] = document.querySelectorAll<HTMLElement>(".di-plan-card");
  const inset = parseFloat(getComputedStyle(first).paddingBottom);
  expect(first.getBoundingClientRect().bottom - bottom(".di-plan-price") - inset).toBeLessThanOrEqual(1);
  expect(second.getBoundingClientRect().top - first.getBoundingClientRect().bottom).toBeCloseTo(16, 0);
  expect(top(".di-plan-frame")).toBeCloseTo(first.getBoundingClientRect().top, 0);
  expect(bottom(".di-plan-frame")).toBeCloseTo(second.getBoundingClientRect().bottom, 0);
});

test("the plans, their details and their features are lists in Safari too", () => {
  show(
    <PlanGrid label="Plans">
      <PlanCard name="Team" price="€49" details={["5 seats"]} />
    </PlanGrid>,
  );
  for (const list of document.querySelectorAll("ul")) expect(list.getAttribute("role"), list.className).toBe("list");
});

test("a feature longer than the card wraps beside its dot, not below it", () => {
  show(
    <PlanGrid label="Plans">
      <PlanCard name="Team" price="€49">
        <PlanFeature>Short</PlanFeature>
        <PlanFeature>
          Every earlier state of an entry, as far back as the history of each of its sources goes
        </PlanFeature>
      </PlanCard>
    </PlanGrid>,
    260,
  );
  const [short, long] = [...document.querySelectorAll(".di-plan-feature-list > li")].map((item) => {
    const text = document.createRange();
    text.selectNodeContents(item);
    const lines = text.getClientRects();
    return { left: lines[0].left, below: lines[0].top - item.getBoundingClientRect().top, lines: lines.length };
  });
  expect(long.lines).toBeGreaterThan(1);
  expect(long.left).toBeCloseTo(short.left, 0);
  expect(long.below).toBeCloseTo(short.below, 0);
});
