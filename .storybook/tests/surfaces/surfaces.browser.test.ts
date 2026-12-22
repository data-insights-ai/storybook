import { afterEach, expect, test } from "vitest";
import { clearanceFindings } from "./clearance";
import { cutoffFindings } from "./cutoff";
import { nestingFindings } from "./nesting";
import { opaque } from "./paint";
import { spacingFindings } from "./spacing";

afterEach(() => document.body.replaceChildren());

const card = "background: #ffffff; border-radius: 12px; padding: 24px; box-shadow: 0 0 0 1px #cccccc;";

function fixture(html: string) {
  const host = document.createElement("div");
  host.style.cssText = "background: #f4efe3; padding: 40px; width: 400px; font: 14px/20px sans-serif;";
  host.innerHTML = html;
  document.body.append(host);
  return host;
}

test("a colour without blue is opaque, a mixed tint is not", () => {
  expect(["rgb(201, 106, 0)", "rgb(0, 0, 0)", "color(srgb 0.1 0.2 0.3)"].map(opaque)).toEqual([true, true, true]);
  expect(["rgba(0, 0, 0, 0)", "transparent", "color(srgb 0.1 0.2 0.3 / 0.06)"].map(opaque)).toEqual([
    false,
    false,
    false,
  ]);
});

test("a label that runs past its card is found, one inside is not", () => {
  const label = (width: number) =>
    fixture(`<div style="${card} width: 200px"><div style="width: ${width}px; white-space: nowrap">
      <button style="width: ${width}px">Assign</button><p style="width: 40px">${"m".repeat(width / 14)}</p></div></div>`);
  expect(clearanceFindings(label(140))).toEqual([]);
  const past = clearanceFindings(label(320)).join("\n");
  expect(past).toMatch(/button runs \d+px past the side/);
  expect(past).toMatch(/"m+" runs \d+px past the side/);
});

test("a mark placed on a card's corner may stand past it", () => {
  const host = fixture(
    `<div style="${card} position: relative">Text<button style="position: absolute; right: -12px; top: 24px">3</button></div>`,
  );
  expect(clearanceFindings(host)).toEqual([]);
});

test("a frame without a fill on a surface is a card on a card; a divided row is not", () => {
  const inner = (border: string) =>
    fixture(`<div style="${card}"><div style="${border}; height: 80px">Group</div></div>`);
  expect(nestingFindings(inner("border: 1px solid #999999"))).toHaveLength(1);
  expect(nestingFindings(inner("border-bottom: 1px solid #999999"))).toEqual([]);
  expect(nestingFindings(inner("border: 1px solid transparent"))).toEqual([]);
});

test("a gap between two steps of the space scale is found, one on a step is not", () => {
  const parts = (gap: number) =>
    fixture(`<div style="${card}"><div>Head</div><div style="margin-top: ${gap}px">Body</div></div>`);
  expect(spacingFindings(parts(12))).toEqual([]);
  expect(spacingFindings(parts(14)).join()).toMatch(/14px between/);
});

test("a chart's label cut at the drawing's edge is found, a whole one is not", () => {
  const label = (x: number) =>
    fixture(
      `<svg width="200" height="40" aria-hidden="true" style="display: block"><text x="${x}" y="20">September</text></svg>`,
    );
  expect(cutoffFindings(label(20))).toEqual([]);
  expect(cutoffFindings(label(170)).join()).toMatch(/"September" is cut \d+px by svg/);
});

test("an ellipsis inside a table's cell hides the value, outside a table it says so", () => {
  const cut = `<span style="display: block; width: 60px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">A long value in a cell</span>`;
  expect(cutoffFindings(fixture(cut))).toEqual([]);
  expect(cutoffFindings(fixture(`<table><tbody><tr><td>${cut}</td></tr></tbody></table>`))).toHaveLength(1);
});
