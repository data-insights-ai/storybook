import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { composeStories } from "@storybook/react-vite";
import "../../../styles/styles.css";
import { Pagination } from "./Pagination";
import * as stories from "./Pagination.stories";

const { UnderATable } = composeStories(stories);

let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

/*
 * A story's play clicks with synthetic events, which Chromium treats like a
 * keyboard and so shows the focus ring. A real pointer press is checked
 * here: the page it chose is a filled cell, with no focus ring around it.
 */
test("a page chosen with the pointer is filled, not ringed", async () => {
  await page.viewport(1280, 720);
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(<UnderATable />));
  await userEvent.click(page.getByRole("button", { name: "Page 37" }));
  await Promise.all(document.getAnimations().map((motion) => motion.finished));
  const chosen = document.querySelector<HTMLElement>('[aria-current="page"]')!;
  expect(chosen.textContent).toBe("37");
  expect(chosen.matches(":focus-visible")).toBe(false);
  const look = getComputedStyle(chosen);
  expect(look.outlineStyle === "none" || look.outlineWidth === "0px").toBe(true);
  expect(look.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
});

const pager = (at: number, pages: number, onPageChange = (_: number) => {}) => (
  <Pagination
    page={at}
    pages={pages}
    onPageChange={onPageChange}
    label="Pages"
    previousLabel="Previous"
    nextLabel="Next"
    pageLabel="Page"
  />
);

/* No test page has a coarse pointer here, so the targets are drawn at their 44px by hand. */
test.each([
  [1, 7],
  [4, 7],
  [1, 400],
  [200, 400],
  [400, 400],
])("page %i of %i fits a table's foot at 320px with a finger's targets", async (at, pages) => {
  await page.viewport(320, 700);
  const host = document.createElement("div");
  // The page's gutter and the foot's edge.
  host.style.cssText = "width: 256px; --di-control-h-sm: 44px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(pager(at, pages)));
  const nav = host.querySelector("nav")!;
  expect(nav.getBoundingClientRect().width).toBeLessThanOrEqual(256);
  const names = [...nav.querySelectorAll("button")].map((button) => button.getAttribute("aria-label"));
  expect(names).toContain("Page 1");
  expect(names).toContain(`Page ${pages}`);
  expect(nav.querySelector('[aria-current="page"]')?.textContent).toBe(String(at));
});

test("the arrow that reaches the last page keeps the focus", async () => {
  await page.viewport(1280, 720);
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const asked: number[] = [];
  const turn = (to: number) => flushSync(() => root!.render(pager(to, 3, (next) => (asked.push(next), turn(next)))));
  turn(2);
  const next = page.getByRole("button", { name: "Next" }).element() as HTMLElement;
  next.focus();
  await userEvent.keyboard("{Enter}");
  await userEvent.keyboard("{Enter}");
  expect(asked).toEqual([3]);
  expect(document.activeElement).toBe(next);
});

test("from a page past the end, Previous goes to the last one", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const asked: number[] = [];
  flushSync(() => root!.render(pager(10, 3, (next) => asked.push(next))));
  await userEvent.click(page.getByRole("button", { name: "Previous" }));
  expect(asked).toEqual([3]);
});
