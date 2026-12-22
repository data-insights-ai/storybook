// Types what `cdp()` returns.
import type {} from "@vitest/browser-playwright";
import { afterEach, expect, test } from "vitest";
import { cdp } from "vitest/browser";
import "./styles.css";

afterEach(() => document.body.replaceChildren());

function region(html: string) {
  document.body.innerHTML = html;
  return getComputedStyle(document.querySelector("#at")!);
}

const ROLES = ["--di-mark", "--di-mark-ring", "--di-mark-ink", "--di-chart-series", "--di-chart-highlight"];
const roles = (html: string) => {
  const style = region(html);
  return ROLES.map((role) => style.getPropertyValue(role));
};

test.each(["light", "dark"])('data-brand="false" takes a region back to the neutral marks (%s)', (theme) => {
  const neutral = roles(`<div data-theme="${theme}"><p id="at"></p></div>`);
  const brand = roles(`<div data-theme="${theme}" data-brand><p id="at"></p></div>`);
  expect(brand).not.toEqual(neutral);
  expect(roles(`<div data-theme="${theme}" data-brand><div data-brand="false"><p id="at"></p></div></div>`)).toEqual(
    neutral,
  );
  expect(roles(`<div data-brand><div data-theme="${theme}" data-brand="false"><p id="at"></p></div></div>`)).toEqual(
    neutral,
  );
  expect(roles(`<div data-brand><div data-theme="${theme}"><p id="at"></p></div></div>`)).toEqual(brand);
});

test("the current row's edge stands at the start of the line in both directions", () => {
  const edge = (dir: string) =>
    region(`<div dir="${dir}"><p id="at" class="di-row di-row-current"></p></div>`).boxShadow;
  expect(edge("ltr")).toMatch(/ 3px 0px 0px 0px inset/);
  expect(edge("rtl")).toMatch(/ -3px 0px 0px 0px inset/);
});

test("in forced colours the current row keeps its edge and no fill of its own", async () => {
  const media = (value: string) =>
    cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value }] });
  await media("active");
  const row = (dir: string) => {
    const { borderLeft, borderRight, backgroundColor } = region(
      `<div dir="${dir}"><p>Plain</p><p id="at" class="di-row di-row-current">Current</p></div>`,
    );
    return { left: borderLeft, right: borderRight, fill: backgroundColor };
  };
  const ltr = row("ltr");
  const rtl = row("rtl");
  const highlight = region('<p id="at" style="background-color: Highlight"></p>').backgroundColor;
  await media("none");
  expect(ltr.left).toBe(`3px solid ${highlight}`);
  expect(ltr.right).toMatch(/^0px/);
  expect(rtl.right).toBe(`3px solid ${highlight}`);
  expect(ltr.fill).not.toBe(highlight);
});
