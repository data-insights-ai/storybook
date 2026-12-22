import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { hydrateRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { ThemeProvider } from "./ThemeProvider";

let root: Root;
const own = document.documentElement.getAttribute("data-theme");

beforeEach(() => {
  const real = window.matchMedia.bind(window);
  vi.spyOn(window, "matchMedia").mockImplementation((query) =>
    query === "(prefers-color-scheme: dark)"
      ? Object.assign(new EventTarget(), { matches: true } as MediaQueryList)
      : real(query),
  );
});

afterEach(() => {
  flushSync(() => root.unmount());
  document.body.replaceChildren();
  vi.restoreAllMocks();
  if (own === null) document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", own);
});

test("a page from the server never turns light on a dark device", async () => {
  const sheets = vi.spyOn(document.documentElement, "setAttribute");
  const host = document.createElement("div");
  host.innerHTML = "<p>Page</p>";
  document.body.append(host);
  root = hydrateRoot(
    host,
    <ThemeProvider>
      <p>Page</p>
    </ThemeProvider>,
  );
  await expect.poll(() => document.documentElement.getAttribute("data-theme")).toBe("dark");
  expect(sheets.mock.calls.filter(([name, value]) => name === "data-theme" && value === "light")).toEqual([]);
});
