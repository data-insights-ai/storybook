import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../styles/styles.css";
import { Tabs } from "./Tabs";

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

const choose = vi.fn();
const strip = (dir: "ltr" | "rtl") => (
  <div dir={dir}>
    <Tabs
      label="Views"
      value="b"
      onChange={choose}
      items={["a", "b", "c"].map((value) => ({ value, label: `View ${value}` }))}
    />
  </div>
);

beforeEach(() => choose.mockClear());

test.each([
  ["{ArrowRight}", "ltr", "c"],
  ["{ArrowLeft}", "ltr", "a"],
  ["{ArrowRight}", "rtl", "a"],
  ["{ArrowLeft}", "rtl", "c"],
] as const)("%s moves to the tab on that side (%s)", async (key, dir, value) => {
  draw(strip(dir));
  host.querySelector<HTMLElement>('[tabindex="0"]')!.focus();
  await userEvent.keyboard(key);
  expect(choose).toHaveBeenCalledExactlyOnceWith(value);
});

test("an arrow with a modifier is the browser's, such as Back", () => {
  draw(strip("ltr"));
  const tab = host.querySelector<HTMLElement>('[tabindex="0"]')!;
  for (const modifier of ["altKey", "metaKey", "ctrlKey"]) {
    const press = new KeyboardEvent("keydown", { key: "ArrowLeft", [modifier]: true, bubbles: true, cancelable: true });
    tab.dispatchEvent(press);
    expect(press.defaultPrevented, modifier).toBe(false);
  }
  expect(choose).not.toHaveBeenCalled();
});
