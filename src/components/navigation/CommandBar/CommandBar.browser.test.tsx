import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../styles/styles.css";
import { CommandBar, CommandRow } from "./CommandBar";

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  flushSync(() => root.unmount());
  document.body.replaceChildren();
});

const draw = (node: ReactNode) => flushSync(() => root.render(node));

const chosen = vi.fn();
const bar = (value: string, rows: string[]) => (
  <CommandBar label="Search" placeholder="Search" value={value} onValueChange={() => {}} hints={[]} privacyNote="local">
    {rows.map((row) => (
      <CommandRow key={row} label={row} meta="case" onSelect={() => chosen(row)} />
    ))}
  </CommandBar>
);
const highlighted = () => host.querySelector("[data-highlighted] .di-option-label")?.textContent;

test("results that arrive after the query start at their first row", () => {
  draw(bar("a", ["Alpha", "Beta"]));
  draw(bar("al", ["Alpha", "Beta"]));
  draw(bar("al", ["Gamma", "Delta", "Alpha"]));
  expect(highlighted()).toBe("Gamma");
});

test("a row the reader moved to stays highlighted when the results change", async () => {
  draw(bar("a", ["Alpha", "Beta"]));
  host.querySelector("input")!.focus();
  await userEvent.keyboard("{ArrowDown}");
  draw(bar("a", ["Gamma", "Alpha", "Beta"]));
  expect(highlighted()).toBe("Beta");
});

test("a new query shows its first row in a list scrolled to the end", async () => {
  const many = Array.from({ length: 60 }, (_, i) => `Case ${i}`);
  draw(bar("c", many));
  host.querySelector("input")!.focus();
  await userEvent.keyboard("{End}");
  const list = host.querySelector('[role="listbox"]')!;
  expect(list.scrollTop).toBeGreaterThan(0);
  draw(bar("ca", many));
  expect(list.scrollTop).toBe(0);
});

test("a key that writes a word through an input method chooses and moves nothing", () => {
  draw(bar("a", ["Alpha", "Beta"]));
  const field = host.querySelector("input")!;
  for (const key of ["ArrowDown", "Enter"])
    field.dispatchEvent(new KeyboardEvent("keydown", { key, isComposing: true, bubbles: true, cancelable: true }));
  expect(highlighted()).toBe("Alpha");
  expect(chosen).not.toHaveBeenCalled();
});
