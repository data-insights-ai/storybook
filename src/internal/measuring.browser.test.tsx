import { afterEach, beforeEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { useRef } from "react";
import { useDelayed } from "./useDelayed";
import { useLineStarts } from "./useLineStarts";

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  flushSync(() => root.unmount());
  host.remove();
});

const frames = async (n: number) => {
  for (let i = 0; i < n; i++) await new Promise((done) => requestAnimationFrame(done));
};

/** Two words that wrap, the second with its separator unless it begins a line. */
function Line() {
  const box = useRef<HTMLDivElement>(null);
  useLineStarts(box, "");
  return (
    <>
      <style>{`#detail:not([data-line-start])::before { content: "· " }`}</style>
      <div ref={box} style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
        <span>Analyst</span>
        <span id="detail">Production</span>
      </div>
    </>
  );
}

test("a separator settles at every width", async () => {
  flushSync(() => root.render(<Line />));
  const detail = host.querySelector<HTMLElement>("#detail")!;
  let changes = 0;
  const watcher = new MutationObserver((records) => (changes += records.length));
  watcher.observe(detail, { attributes: true });
  for (let width = 160; width > 90; width -= 2) {
    host.style.width = `${width}px`;
    await frames(3);
    changes = 0;
    await frames(4);
    expect(changes, `${width}px`).toBe(0);
  }
  watcher.disconnect();
});

function Wait({ delay }: { delay: number }) {
  return <p>{useDelayed(delay) ? "shown" : "held"}</p>;
}

test("a wait whose delay turns to 0 shows at once", () => {
  flushSync(() => root.render(<Wait delay={60000} />));
  expect(host.textContent).toBe("held");
  flushSync(() => root.render(<Wait delay={0} />));
  expect(host.textContent).toBe("shown");
});
