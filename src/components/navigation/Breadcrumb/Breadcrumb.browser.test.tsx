import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../styles/styles.css";
import { Breadcrumb } from "./Breadcrumb";

let root: Root;
let host: HTMLElement;

beforeEach(async () => {
  await page.viewport(1280, 720);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  flushSync(() => root.unmount());
  document.body.replaceChildren();
});

const draw = (node: ReactNode) => flushSync(() => root.render(node));

const trail = (record: string, linked = true) => (
  <Breadcrumb
    label="Breadcrumb"
    collapseLabel="Show the full path"
    items={["Cases", "Europe", "Vienna", "Archive", record].map((label) => ({
      label,
      href: linked ? "#" : undefined,
    }))}
  />
);
const fold = () => host.querySelector<HTMLElement>(".di-breadcrumb-fold");

test("opening the fold moves the focus to the first ancestor it shows", async () => {
  draw(trail("C-1"));
  fold()!.focus();
  await userEvent.keyboard("{Enter}");
  expect(fold()).toBeNull();
  expect(document.activeElement?.textContent).toBe("Europe");
});

test("an ancestor without a link takes the focus too", async () => {
  draw(trail("C-1", false));
  fold()!.focus();
  await userEvent.keyboard("{Enter}");
  expect(document.activeElement?.textContent).toContain("Europe");
});

test("another record's path is folded again", () => {
  draw(trail("C-1"));
  flushSync(() => fold()!.click());
  draw(trail("C-1"));
  expect(fold()).toBeNull();
  draw(trail("C-2"));
  expect(fold()).not.toBeNull();
});
