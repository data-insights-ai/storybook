import { afterEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { Button } from "../../actions/Button";
import { AppShellBar, AppShellBarEnd } from "./AppShellBar";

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
