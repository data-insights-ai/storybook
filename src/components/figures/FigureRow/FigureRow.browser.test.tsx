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

test.each([
  [3, 1],
  [4, 2],
  [5, 1],
  [6, 2],
])("%i figures on a phone take %i columns, never one figure alone under the others", async (count, columns) => {
  const host = document.createElement("div");
  host.style.width = "340px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <FigureRow label="Figures">
        {Array.from({ length: count }, (_, i) => (
          <Figure key={i} label="Accounts" value="1,064,220" />
        ))}
      </FigureRow>,
    ),
  );
  await document.fonts.ready;
  await new Promise((done) => requestAnimationFrame(done));
  const list = host.querySelector(".di-figure-list")!;
  expect(getComputedStyle(list).gridTemplateColumns.split(" ")).toHaveLength(columns);
});
