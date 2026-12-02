import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { MultiComboBox } from "./MultiComboBox";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

// A dialog focuses its first field: a list that opened on focus alone would cover the fields under it, as a
// ComboBox's does not.
test("focus alone opens no list; the toggle does", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <MultiComboBox
        id="roles"
        label="Role"
        toggleLabel="Show roles"
        removeLabel={(label) => `Remove ${label}`}
        values={[]}
        onChange={() => {}}
        options={[
          { value: "actor", label: "Actor" },
          { value: "target", label: "Target" },
        ]}
      />,
    ),
  );
  flushSync(() => host.querySelector<HTMLInputElement>("input")!.focus());
  expect(document.querySelector("[role=listbox]")).toBeNull();

  await userEvent.click(host.querySelector<HTMLButtonElement>("button[aria-label='Show roles']")!);
  await expect.poll(() => document.querySelector("[role=listbox]")).not.toBeNull();
});

// A chosen option's check sits on the middle of its label's first line, with lines under the label or
// without, in a row of a finger's height (44px) as at a desk.
test("a chosen option's check is centred on its label's first line", async () => {
  const host = document.createElement("div");
  host.style.setProperty("--di-option-h", "44px");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <MultiComboBox
        id="people"
        label="People"
        toggleLabel="Show people"
        removeLabel={(label) => `Remove ${label}`}
        values={["nora", "ben"]}
        onChange={() => {}}
        options={[
          { value: "nora", label: "Nora Feld", detail: ["nora.feld@data-insights.ai"] },
          { value: "ben", label: "Ben Ort" },
        ]}
      />,
    ),
  );
  await userEvent.click(host.querySelector<HTMLButtonElement>("button[aria-label='Show people']")!);
  await expect.poll(() => document.querySelectorAll("[role=option]").length).toBe(2);
  for (const option of document.querySelectorAll("[role=option]")) {
    const check = option.querySelector(".di-multicombo-check")!.getBoundingClientRect();
    const label = option.querySelector(".di-option-label")!;
    const line = parseFloat(getComputedStyle(label).lineHeight);
    const first = label.getBoundingClientRect().top + line / 2;
    expect(Math.abs(check.top + check.height / 2 - first)).toBeLessThanOrEqual(1);
  }
});
