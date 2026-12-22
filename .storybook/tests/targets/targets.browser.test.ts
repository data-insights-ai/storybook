import { afterEach, expect, test } from "vitest";
import { targetFindings } from "./targets";

afterEach(() => document.body.replaceChildren());

/** A 28px button whose `::after` reaches `size` round its centre, as `.di-hit` draws it. */
function hit(size: number, frame = "", own = "") {
  document.body.innerHTML = `
    <style>
      :root { --di-target: 44px; }
      .hit { display: block; position: relative; width: 28px; height: 28px; padding: 0; border: 0; ${own} }
      .hit::after { content: ""; position: absolute; top: 50%; left: 50%; width: ${size}px; height: ${size}px; translate: -50% -50%; }
    </style>
    <div style="margin: 40px; width: fit-content; ${frame}"><button class="hit" aria-label="Close"></button></div>`;
  return targetFindings(document.body);
}

test("a hit area of 44px round a small control is a target, one of 30px is not", () => {
  expect(hit(44)).toEqual([]);
  expect(hit(30)).toEqual(['button.hit "Close" 30×30px']);
});

test("a hit area its control or a frame round it cuts away does not count", () => {
  expect(hit(44, "", "overflow: hidden;")).toEqual(['button.hit "Close" 28×28px, cut by button.hit']);
  expect(hit(44, "overflow: hidden;")).toEqual(['button.hit "Close" 28×28px, cut by div']);
  expect(hit(44, "overflow: hidden; padding: 8px;")).toEqual([]);
});

test("a frame that scrolls brings the rest of a hit area into view, except before its start", () => {
  expect(hit(44, "overflow: auto; padding: 8px 0 0 8px;")).toEqual([]);
  expect(hit(44, "overflow: auto;")).toEqual(['button.hit "Close" 36×36px, cut by div']);
});
