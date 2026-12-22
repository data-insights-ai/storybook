import { afterEach, expect, test, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { Figure } from "../Figure";
import { FigureRow } from "./FigureRow";

let root: Root | undefined;
afterEach(() => {
  vi.unstubAllGlobals();
  root?.unmount();
  document.body.replaceChildren();
});

test("renders where there is no ResizeObserver, as in a product's jsdom tests", () => {
  vi.stubGlobal("ResizeObserver", undefined);
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <FigureRow label="Figures">
        <Figure label="Open" value="4" />
      </FigureRow>,
    ),
  );
  expect(host.textContent).toContain("Open");
});
