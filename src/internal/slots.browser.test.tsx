import { afterEach, beforeEach, expect, test } from "vitest";
import { createElement, Fragment, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { takeSlot, unwrapped } from "./slots";

function End({ children }: { children?: ReactNode }) {
  return <footer>{children}</footer>;
}

function Slotted({ children }: { children: ReactNode }) {
  const [end, rest] = takeSlot(children, End);
  return createElement("div", null, rest, end);
}

function Opened({ children }: { children: ReactNode }) {
  return <div>{unwrapped(children)}</div>;
}

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  root.unmount();
  host.remove();
});

const draw = (node: ReactNode) => flushSync(() => root.render(node));

test.each([
  ["takeSlot", Slotted],
  ["unwrapped", Opened],
])("%s: a field keeps its text and focus while a mapped list before it grows", (_, Frame) => {
  const page = (ids: string[]) => (
    <Frame>
      <>
        {ids.map((id) => (
          <p key={id}>{id}</p>
        ))}
      </>
      {ids.map((id) => (
        <p key={id}>{id}</p>
      ))}
      <input aria-label="Name" />
    </Frame>
  );
  draw(page(["a"]));
  const field = host.querySelector("input")!;
  field.focus();
  field.value = "typed";
  draw(page(["a", "b", "c"]));
  expect(host.querySelector("input")).toBe(field);
  expect(document.activeElement).toBe(field);
  expect(field.value).toBe("typed");
});

test.each([
  ["takeSlot", Slotted],
  ["unwrapped", Opened],
])("%s: two lists with equal ids keep every entry apart", (_, Frame) => {
  const page = (cases: string[], people: string[]) => (
    <Frame>
      {cases.map((id) => (
        <i key={id}>case {id}</i>
      ))}
      <Fragment key="people">
        {people.map((id) => (
          <b key={id}>person {id}</b>
        ))}
      </Fragment>
      {people.map((id) => (
        <u key={id}>note {id}</u>
      ))}
    </Frame>
  );
  const texts = () => [...host.querySelectorAll("i, b, u")].map((el) => el.textContent);
  draw(page(["1", "2"], ["1", "2"]));
  const second = host.querySelectorAll("b")[1];
  draw(page(["2"], ["2", "1"]));
  expect(texts()).toEqual(["case 2", "person 2", "person 1", "note 2", "note 1"]);
  expect(host.querySelectorAll("b")[0]).toBe(second);
});
