import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { useState } from "react";
import "../../../../styles/styles.css";
import { CompletingTextArea, type Completion } from "./CompletingTextArea";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

const suggest = (text: string, caret: number): Completion | undefined =>
  text.slice(0, caret).endsWith("ev")
    ? {
        items: [
          { value: "event", label: "event" },
          { value: "evidence", label: "evidence" },
        ],
        apply: (value) => ({
          text: text.slice(0, caret - 2) + value + text.slice(caret),
          caret: caret - 2 + value.length,
        }),
      }
    : undefined;

function Field() {
  const [value, setValue] = useState("");
  return (
    <CompletingTextArea
      id="x"
      label="Condition"
      value={value}
      onValueChange={setValue}
      suggest={suggest}
      suggestionsLabel="Fields"
      suggestionsCount={(n) => `${n} fields`}
    />
  );
}

test("arrows move the highlight, Tab takes it, Escape closes, and focus stays in the text", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(<Field />));
  const field = host.querySelector("textarea")!;
  await userEvent.click(field);
  await userEvent.keyboard("a ev");
  expect(host.querySelector("[role=listbox]")).not.toBeNull();
  expect(field.getAttribute("aria-activedescendant")).toBe("x-suggestions-0");
  expect(host.querySelector("[role=status]")?.textContent).toBe("2 fields");
  await userEvent.keyboard("{ArrowDown}{Tab}");
  expect(field.value).toBe("a evidence");
  // The caret stands after the taken word in the same commit, before the next key can land.
  expect(field.selectionStart).toBe("a evidence".length);
  expect(document.activeElement).toBe(field);
  expect(host.querySelector("[role=listbox]")).toBeNull();
  await userEvent.keyboard(" ev{Escape}");
  expect(host.querySelector("[role=listbox]")).toBeNull();
  expect(field.hasAttribute("aria-activedescendant")).toBe(false);
});

test("a moved caret drops the list, so Enter makes a new line instead of taking a completion", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(<Field />));
  const field = host.querySelector("textarea")!;
  await userEvent.click(field);
  await userEvent.keyboard("a ev");
  expect(host.querySelector("[role=listbox]")).not.toBeNull();
  await userEvent.keyboard("{ArrowLeft}{Enter}");
  expect(field.value).toBe("a e\nv");
  expect(host.querySelector("[role=listbox]")).toBeNull();
});

function Paths({ hint }: { hint?: string }) {
  const [value, setValue] = useState("");
  return (
    <CompletingTextArea
      id="p"
      label="Path"
      hint={hint}
      value={value}
      onValueChange={setValue}
      suggest={(text) => ({
        items: Array.from({ length: 40 }, (_, i) => ({ value: `path${i}`, label: `path${i}` })),
        apply: (value) => ({ text: text + value, caret: text.length + value.length }),
      })}
      suggestionsLabel="Paths"
      suggestionsCount={(n) => `${n} paths`}
    />
  );
}

async function openPaths(hint?: string) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(<Paths hint={hint} />));
  const field = host.querySelector("textarea")!;
  await userEvent.click(field);
  await userEvent.keyboard("a");
  return { host, field, list: host.querySelector(".di-completing-popover")! };
}

test("the highlight scrolls into view in a long list", async () => {
  const { host, list } = await openPaths();
  await userEvent.keyboard("{ArrowUp}");
  const option = host.querySelector("[aria-selected=true]")!.getBoundingClientRect();
  expect(option.bottom).toBeLessThanOrEqual(list.getBoundingClientRect().bottom);
});

test("the list opens under the text, over the hint", async () => {
  const { field, list } = await openPaths("A path in the event.");
  expect(Math.abs(list.getBoundingClientRect().top - field.getBoundingClientRect().bottom)).toBeLessThanOrEqual(1);
});

test("Shift+Tab, a key of a composition and a right click take nothing", async () => {
  const { host, field } = await openPaths();
  flushSync(() =>
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true })),
  );
  await userEvent.click(host.querySelector("[role=option]")!, { button: "right" });
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  expect(field.value).toBe("a");
});
