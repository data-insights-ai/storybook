import { afterEach, expect, test } from "vitest";
import { focusFirstField } from "./shortcutKeys";

afterEach(() => document.body.replaceChildren());

const focusedIn = (html: string) => {
  const form = document.createElement("form");
  form.innerHTML = html;
  document.body.append(form);
  expect(focusFirstField(form)).toBe(true);
  return document.activeElement?.id;
};
const radio = (id: string, more = "", name = "kind") => `<input type="radio" name="${name}" id="${id}" ${more}>`;

test("a group with a chosen radio takes the focus there", () => {
  expect(focusedIn(radio("a") + radio("b", "checked") + radio("c"))).toBe("b");
});

test("a group without one takes it at its first radio, whatever another group holds", () => {
  expect(focusedIn(radio("a") + radio("b") + radio("c", "checked", "other"))).toBe("a");
});

test("a field before the group still comes first", () => {
  expect(focusedIn('<input id="name">' + radio("a") + radio("b", "checked"))).toBe("name");
});
