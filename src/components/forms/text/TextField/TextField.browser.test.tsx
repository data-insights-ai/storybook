import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import type { ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { Select } from "../../select/Select";
import { SearchField } from "../SearchField";
import { TextArea } from "../TextArea";
import { TextField } from "./TextField";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function show(node: ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
  return host;
}

test.each([
  ["TextField", <TextField id="f" label="Name" hint="As on the invoice." aria-describedby="more" />],
  ["TextArea", <TextArea id="f" label="Name" hint="As on the invoice." aria-describedby="more" />],
  [
    "Select",
    <Select id="f" label="Name" hint="As on the invoice." aria-describedby="more">
      <option>Audit</option>
    </Select>,
  ],
])("%s joins the caller's description with its hint", (_name, node) => {
  expect(show(node).querySelector("#f")!.getAttribute("aria-describedby")).toBe("f-hint more");
});

test("the pointer over an invalid field keeps the error edge", async () => {
  const input = show(<TextField id="f" label="Name" hint="Enter a name." hintTone="error" />).querySelector("input")!;
  input.style.transition = "none";
  const edge = getComputedStyle(input).borderColor;
  await userEvent.hover(input);
  expect(getComputedStyle(input).borderColor).toBe(edge);
});

test("a hidden label leaves the slot beside it in sight", () => {
  const link = show(
    <TextField id="f" label="Password" hideLabel>
      <a href="#reset">Forgot password?</a>
    </TextField>,
  ).querySelector("a")!;
  expect(link.closest(".di-sr")).toBeNull();
});

test("rows sets the height of a text area", () => {
  const host = show(
    <>
      <TextArea id="one" label="One" rows={1} />
      <TextArea id="usual" label="Usual" />
      <TextArea id="three" label="Three" rows={3} />
    </>,
  );
  const height = (id: string) => host.querySelector(`#${id}`)!.getBoundingClientRect().height;
  expect(height("one")).toBeLessThan(height("three"));
  expect(height("usual")).toBe(height("three"));
});

test("two search fields without an id each keep their own label", () => {
  const host = show(
    <>
      <SearchField label="Search hosts" />
      <SearchField label="Search rules" />
    </>,
  );
  const [hosts, rules] = [...host.querySelectorAll("input")];
  expect(hosts!.labels![0]!.textContent).toBe("Search hosts");
  expect(rules!.labels![0]?.textContent).toBe("Search rules");
});
