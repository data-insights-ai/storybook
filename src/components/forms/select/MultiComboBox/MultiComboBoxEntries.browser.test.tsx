import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { MultiComboBox } from "./MultiComboBox";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function show(node: ReactNode, width = "480px") {
  const host = document.createElement("div");
  host.style.width = width;
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
  return host;
}

type Props = Partial<Parameters<typeof MultiComboBox>[0]>;
const entries = () => [...document.querySelectorAll(".di-token-text")].map((entry) => entry.textContent);

function People({ values: start = [], ...props }: Props) {
  const [values, setValues] = useState<readonly string[]>(start);
  return (
    <MultiComboBox
      id="people"
      label="People"
      toggleLabel="Show people"
      removeLabel={(label) => `Remove ${label}`}
      values={values}
      onChange={setValues}
      {...props}
    />
  );
}

const nora = { value: "u-nora", label: "Nora Feld" };
const lea = { value: "u-lea", label: "Lea Hofmann" };
const button = (name: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);

test("a value missing from the options keeps its entry through a change", async () => {
  const host = show(<People options={[nora, lea]} values={["u-old", "u-nora"]} />);
  expect(button("Remove u-old")).not.toBeNull();
  await userEvent.click(host.querySelector("input")!);
  await userEvent.keyboard("lea{ArrowDown}{Enter}");
  await expect.poll(entries).toEqual(["u-old", "Nora Feld", "Lea Hofmann"]);
});

test("suggestions that arrive while typing keep the input and its focus", async () => {
  const input = show(<People freeEntry options={[]} />).querySelector("input")!;
  await userEvent.click(input);
  await userEvent.keyboard("no");
  flushSync(() => root!.render(<People freeEntry options={[nora]} />));
  expect(document.activeElement).toBe(input);
  expect(input.value).toBe("no");
});

test("remove buttons are reached by Tab beside a list, and removing by key leaves the focus in the field", async () => {
  const input = show(<People options={[nora, lea]} values={["u-nora", "u-lea"]} />).querySelector("input")!;
  await userEvent.tab();
  expect(document.activeElement).toBe(button("Remove Nora Feld"));
  await userEvent.keyboard("{Enter}");
  expect(entries()).toEqual(["Lea Hofmann"]);
  expect(document.activeElement).toBe(input);
});

test.each([false, true])(
  "keys of a composition and a held Backspace leave the entries (free entry %s)",
  (freeEntry) => {
    const input = show(
      <People freeEntry={freeEntry} options={[nora, lea]} values={["u-nora", "u-lea"]} />,
    ).querySelector("input")!;
    for (const init of [{ isComposing: true }, { repeat: true }])
      flushSync(() => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true, ...init })));
    expect(entries()).toEqual(["Nora Feld", "Lea Hofmann"]);
  },
);

test("a pasted list replaces the selected text", async () => {
  const input = show(<People freeEntry />).querySelector("input")!;
  await userEvent.click(input);
  await userEvent.keyboard("foo");
  input.select();
  const clipboardData = new DataTransfer();
  clipboardData.setData("text", "a@data-insights.ai, b@data-insights.ai");
  flushSync(() => input.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true })));
  expect(entries()).toEqual(["a@data-insights.ai", "b@data-insights.ai"]);
});

test("a search keeps the label of a value chosen before the field opened", () => {
  const search = (options: Props["options"]) => (
    <People onQueryChange={() => {}} options={options} values={["u-nora"]} />
  );
  show(search([nora]));
  flushSync(() => root!.render(search([lea])));
  expect(button("Remove Nora Feld")).not.toBeNull();
});

test("a list open when the field is disabled stays closed when it is enabled again", async () => {
  const host = show(<People options={[nora]} />);
  await userEvent.click(button("Show people")!);
  await expect.poll(() => document.querySelector("[role=listbox]")).not.toBeNull();
  flushSync(() => root!.render(<People options={[nora]} disabled />));
  flushSync(() => root!.render(<People options={[nora]} />));
  expect(host.querySelector("input")!.getAttribute("aria-expanded")).toBe("false");
});

test("the pointer over a rejected field keeps the error edge", async () => {
  const field = show(<People options={[nora]} hint="Choose someone." hintTone="error" />).querySelector<HTMLElement>(
    ".di-token-field",
  )!;
  const edge = getComputedStyle(field).borderColor;
  await userEvent.hover(field);
  expect(getComputedStyle(field).borderColor).toBe(edge);
});

/** Text as a touch keyboard brings it: no key is named, the input's text only changes. */
function insert(input: HTMLInputElement, text: string) {
  input.focus();
  for (const letter of text) document.execCommand("insertText", false, letter);
}

test.each([
  ["without a list", undefined],
  ["with suggestions", [nora]],
])("%s, a separator from a touch keyboard makes an entry", async (_, options) => {
  const input = show(<People freeEntry options={options} />).querySelector("input")!;
  insert(input, "a@x.example, b@x.example;c@x.example ");
  await expect.poll(entries).toEqual(["a@x.example", "b@x.example", "c@x.example"]);
  expect(input.value).toBe("");
});
