import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../../styles/styles.css";
import { PullQuote } from "../PullQuote";
import { SourceEntry, SourceList } from "../SourceList";
import { Prose } from "./Prose";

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

const long = `https://hooks.data-insights.ai/${"events".repeat(12)}`;

test("a word longer than the measure breaks, in a paragraph, a list and code", () => {
  show(
    <Prose>
      <p>{long}</p>
      <ul>
        <li>{long}</li>
      </ul>
      <p>
        <code>{long}</code>
      </p>
    </Prose>,
    280,
  );
  expect(one(".di-prose").scrollWidth).toBeLessThanOrEqual(280);
});

test("a component set into the text keeps its own look", () => {
  const parts = (
    <>
      <PullQuote>What writes is what commits.</PullQuote>
      <SourceList>
        <SourceEntry n={1} id="src-1">
          Handbook
        </SourceEntry>
      </SourceList>
    </>
  );
  const look = () => [".di-pull", ".di-source-list"].map((part) => getComputedStyle(one(part)).padding);
  show(parts);
  const alone = look();
  show(
    <Prose>
      <p>Before.</p>
      {parts}
    </Prose>,
  );
  expect(look()).toEqual(alone);
});
