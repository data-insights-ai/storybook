import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { Step, StepFooter, Steps } from "./Steps";

let root: Root;

afterEach(() => {
  flushSync(() => root.unmount());
  document.body.replaceChildren();
});

test("a list's step ends with its footer, wherever it was written", () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root.render(
      <Steps variant="list" label="Pipeline">
        <Step title="Process" tone="warn">
          <StepFooter>41 min behind</StepFooter>
          Records are parsed.
        </Step>
      </Steps>,
    ),
  );
  expect(host.querySelector(".di-step-row-body")?.textContent).toBe("ProcessRecords are parsed.41 min behind");
});
