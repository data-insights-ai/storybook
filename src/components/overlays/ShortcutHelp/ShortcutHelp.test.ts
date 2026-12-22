import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { ShortcutHelp } from "./ShortcutHelp";

test("renders on a server, also open", () => {
  const labels = { search: "Search", create: "Create", edit: "Edit", help: "Help", close: "Close" };
  const page = createElement(ShortcutHelp, { title: "Keys", closeLabel: "Close", labels, open: true });
  expect(() => renderToString(page)).not.toThrow();
});
