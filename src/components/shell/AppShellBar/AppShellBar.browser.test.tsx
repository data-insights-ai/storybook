import { afterEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../styles/styles.css";
import { Button } from "../../actions/Button";
import { AppShellBar, AppShellBarEnd, AppShellBarKeep } from "./AppShellBar";

/* The popover's chunk arrives when the test says, so the button shown until then can be focused first. */
const arrived = vi.hoisted(() => {
  let resolve = () => {};
  const promise = new Promise<void>((done) => (resolve = done));
  return { promise, resolve: () => resolve() };
});
vi.mock("./AppShellBarMore", async (importOriginal) => {
  await arrived.promise;
  return importOriginal();
});

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

test("the loaded overflow trigger takes the focus from the button shown while it loaded", async () => {
  await page.viewport(360, 700);
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <AppShellBar>
        <span>A page name long enough to leave the end no room</span>
        <AppShellBarEnd moreLabel="More">
          <span>Demo data off</span>
          <Button variant="ghost">Refresh the sources</Button>
        </AppShellBarEnd>
      </AppShellBar>,
    ),
  );
  const shown = await vi.waitFor(() => {
    const button = host.querySelector<HTMLButtonElement>('button[aria-label="More"]');
    expect(button).not.toBeNull();
    return button!;
  });
  expect(shown).not.toHaveAttribute("aria-haspopup");
  shown.focus();

  arrived.resolve();
  // The popover's modules load now; on a busy run that outlasts the default second.
  await vi.waitFor(
    () => {
      const trigger = host.querySelector('button[aria-label="More"][aria-haspopup]');
      expect(trigger).not.toBeNull();
      expect(trigger).toHaveFocus();
    },
    { timeout: 5000 },
  );
});

const bar = (end: ReactNode, keep?: ReactNode) => (
  <AppShellBar>
    <span>Overview</span>
    <AppShellBarEnd moreLabel="More">
      {end}
      <AppShellBarKeep>{keep}</AppShellBarKeep>
    </AppShellBarEnd>
  </AppShellBar>
);
const status = <Button variant="ghost">Refresh every source of the register</Button>;
const more = () => document.querySelector<HTMLElement>('button[aria-label="More"]');

test("an end that arrives after the bar folds too", async () => {
  arrived.resolve();
  await page.viewport(360, 700);
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(bar(null)));
  flushSync(() => root!.render(bar(status)));
  await expect.poll(more).not.toBeNull();
});

test("a kept control that grows folds the rest", async () => {
  await page.viewport(480, 700);
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(bar(status)));
  // The first sizes are reported a frame late.
  await new Promise((done) => setTimeout(done, 100));
  expect(more()).toBeNull();
  flushSync(() => root!.render(bar(status, <span>Nora Feld, Northwind Security</span>)));
  await expect.poll(more).not.toBeNull();
});

test("the overflow panel stays closed when the bar folds again", async () => {
  arrived.resolve();
  await page.viewport(360, 700);
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(bar(status)));
  const loaded = () => document.querySelector<HTMLElement>('button[aria-label="More"][aria-haspopup]');
  await expect.poll(loaded, { timeout: 5000 }).not.toBeNull();
  loaded()!.click();
  await expect.poll(() => document.querySelector(".di-topbar-more")).not.toBeNull();
  await page.viewport(1200, 700);
  await expect.poll(more).toBeNull();
  await page.viewport(360, 700);
  await expect.poll(loaded).not.toBeNull();
  await new Promise((done) => setTimeout(done, 100));
  expect(document.querySelector(".di-topbar-more")).toBeNull();
});
