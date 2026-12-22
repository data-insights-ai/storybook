import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { ChainTimeline, type ChainTimelineEvent } from "./ChainTimeline";

let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function markersOf(places: [lane: string, at: number][]) {
  const events = places.map(([lane, at], i): ChainTimelineEvent => ({ id: String(i), lane, at, label: `step ${i}` }));
  const lanes = [
    { id: "a", label: "Workstation" },
    { id: "b", label: "File server" },
  ];
  const host = document.createElement("div");
  host.style.width = "800px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(<ChainTimeline label="Chain" lanes={lanes} events={events} startLabel="08:00" endLabel="09:00" />),
  );
  return [...document.querySelectorAll<HTMLElement>(".di-chain-marker")];
}

const touching = (markers: HTMLElement[]) => {
  const boxes = markers.map((m) => m.getBoundingClientRect());
  return boxes.flatMap((a, i) =>
    boxes.slice(i + 1).filter((b) => a.top < b.bottom && b.top < a.bottom && a.left <= b.right && b.left <= a.right),
  );
};

test("two steps on one lane with a hop between them are one marker that names both", () => {
  const markers = markersOf([
    ["a", 50],
    ["b", 50.2],
    ["a", 50.4],
    ["a", 50.6],
  ]);
  expect(markers.map((m) => m.textContent)).toEqual(["01, 03–04", "02"]);
  expect(touching(markers)).toEqual([]);
});

test("a range is as wide as it is drawn when the next step is placed", () => {
  for (let next = 5; next < 12; next += 0.25) {
    const markers = markersOf([
      ["a", 0],
      ["a", 1],
      ["a", next],
    ]);
    expect(touching(markers), `next step at ${next}`).toEqual([]);
    root!.unmount();
    document.body.replaceChildren();
  }
});
