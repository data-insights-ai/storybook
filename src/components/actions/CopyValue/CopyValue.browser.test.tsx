import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../styles/styles.css";
import { SecretReveal } from "../SecretReveal";
import { CopyValue } from "./CopyValue";

let root: Root | undefined;

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, "clipboard");
  root?.unmount();
  document.body.replaceChildren();
});

function show(node: ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
}

const clipboard = (value: unknown) => Object.defineProperty(navigator, "clipboard", { configurable: true, value });

const value = (
  <CopyValue value="req-7f3a" copyLabel="Copy ID" copiedLabel="Copied" failedLabel="Not copied. Copy it yourself." />
);
const secret = (
  <SecretReveal
    title="Copy the key now"
    body="It is shown once."
    label="API key"
    value="dik_394713b0"
    copyLabel="Copy key"
    copiedLabel="Copied"
    failedLabel="Not copied. Copy it yourself."
  />
);

test.each([
  ["a refused clipboard", { writeText: () => Promise.reject(new DOMException("refused", "NotAllowedError")) }],
  ["no clipboard", undefined],
])("%s is shown and said, and the value is selected", async (_, given) => {
  for (const [node, name, text] of [
    [value, "Copy ID", "req-7f3a"],
    [secret, "Copy key", "dik_394713b0"],
  ] as const) {
    clipboard(given);
    show(node);
    await userEvent.click(page.getByRole("button", { name }));
    const said = page.getByText("Not copied. Copy it yourself.");
    await expect.element(said).toBeVisible();
    expect(said.element().closest('[aria-live="polite"]')).not.toBeNull();
    expect(said.element().getBoundingClientRect().width).toBeGreaterThan(50);
    expect(getSelection()!.toString()).toBe(text);
    root!.unmount();
  }
});

test("a second press says copied again and starts its time anew", async () => {
  clipboard({ writeText: () => Promise.resolve() });
  show(value);
  const press = () => userEvent.click(page.getByRole("button", { name: "Copy ID" }));
  await press();
  const first = page.getByText("Copied", { exact: true }).element();
  await new Promise((done) => setTimeout(done, 1000));
  await press();
  await expect.poll(() => first.isConnected).toBe(false);
  await new Promise((done) => setTimeout(done, 1000));
  await expect.element(page.getByText("Copied", { exact: true })).toBeInTheDocument();
});

test("the secret's box carries its name", () => {
  show(secret);
  expect(page.getByRole("group", { name: "API key" }).element().textContent).toBe("dik_394713b0");
});
