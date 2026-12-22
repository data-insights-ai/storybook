import { afterEach, expect, test } from "vitest";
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
