import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { SkipLink } from "./SkipLink";

let root: Root;

afterEach(() => {
  flushSync(() => root.unmount());
  document.body.replaceChildren();
});

test("a target that takes no focus of its own is focused all the same", () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root.render(
      <>
        <SkipLink label="Skip to the results" target="results" />
        <section id="results">Results</section>
      </>,
    ),
  );
  host.querySelector("a")!.click();
  expect(document.activeElement?.id).toBe("results");
});
