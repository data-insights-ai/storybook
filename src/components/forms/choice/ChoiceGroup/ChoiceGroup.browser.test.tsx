import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import type { ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { Checkbox } from "../Checkbox";
import { Switch } from "../Switch";
import { ChoiceGroup, type ChoiceAppearance } from "./ChoiceGroup";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function show(node: ReactNode, dir = "ltr") {
  const host = document.createElement("div");
  host.dir = dir;
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
}

const settled = () => Promise.all(document.getAnimations().map((animation) => animation.finished));
const colour = (selector: string) => getComputedStyle(document.querySelector(selector)!).color;
const token = (name: string) => {
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.color = `var(${name})`;
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
};

test("a disabled group greys the boxes laid out in it", () => {
  show(
    <ChoiceGroup legend="Notify on" disabled>
      <Checkbox id="a" label="Failed ingest" />
    </ChoiceGroup>,
  );
  expect(colour(".di-choice-label")).toBe(token("--di-text-disabled"));
});

test("the dash of a disabled box is in the disabled ink", () => {
  show(<Checkbox id="a" label="All" indeterminate disabled />);
  expect(colour(".di-choice-dash")).toBe(token("--di-text-disabled"));
});

test("a box stays partly chosen after a click its owner does not follow", async () => {
  show(<Checkbox id="a" label="All" indeterminate checked={false} onChange={() => {}} />);
  await userEvent.click(document.querySelector("#a")!);
  expect(document.querySelector<HTMLInputElement>("#a")!.indeterminate).toBe(true);
});

const options = [
  { value: "30 days", label: "Comfortable", name: "Thirty days", description: "The default.", more: "Counted daily." },
  { value: "1y", label: "Compact" },
];
const group = (appearance: ChoiceAppearance, value: string) => (
  <ChoiceGroup
    legend="Keep"
    name="keep"
    appearance={appearance}
    options={options}
    value={value}
    onChange={() => {}}
    hint="Help"
  >
    <p id="detail">Detail</p>
  </ChoiceGroup>
);

test("choosing a segment moves none of its neighbours", async () => {
  show(group("segments", "30 days"));
  const widths = () =>
    [...document.querySelectorAll(".di-choice-segment")].map((segment) => segment.getBoundingClientRect().width);
  await document.fonts.ready;
  const before = widths();
  flushSync(() => root!.render(group("segments", "1y")));
  await settled();
  expect(widths()).toEqual(before);
});

test("a listed option is read by its name and described by its line and the rest of it", () => {
  show(group("list", "1y"));
  const input = document.querySelector("input")!;
  expect(input.getAttribute("aria-label")).toBe("Thirty days");
  const described = input.getAttribute("aria-describedby")!.split(" ");
  expect(described.map((id) => document.getElementById(id)?.textContent)).toEqual(["The default.", "Counted daily."]);
  expect(document.querySelector<HTMLElement>(".di-choice")!.title).toBe("Counted daily.");
});

test.each(["list", "segments", "toggles", "cards"] as const)("%s: the hint stands before the detail", (appearance) => {
  show(group(appearance, "1y"));
  const order = document.querySelector(".di-field-hint")!.compareDocumentPosition(document.querySelector("#detail")!);
  expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test("right to left, a switch turns on towards its end", async () => {
  show(<Switch id="s" title="Seal" on onToggle={() => {}} />, "rtl");
  await settled();
  const track = document.querySelector(".di-switch")!.getBoundingClientRect();
  const thumb = document.querySelector(".di-switch-thumb")!.getBoundingClientRect();
  expect(thumb.left - track.left).toBeCloseTo(3, 0);
});
