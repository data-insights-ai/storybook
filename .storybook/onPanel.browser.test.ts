import type { StoryContext } from "@storybook/react-vite";
import { createElement, type ReactElement } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, test } from "vitest";
import { Button } from "../src/components/actions/Button";
import { TextField } from "../src/components/forms/text/TextField";
import { onPanel } from "./onPanel";
import "../src/styles/styles.css";
import "./preview.css";

let root: Root | undefined;
afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

/** The panel's content box and the box of the story's element in it. */
function shown(story: ReactElement, selector: string) {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.width = "600px";
  root = createRoot(host);
  const decorated = onPanel("Sources")((() => story) as never, {} as StoryContext) as ReactElement;
  flushSync(() => root!.render(decorated));
  return {
    content: host.querySelector(".di-panel-content")!.getBoundingClientRect(),
    element: host.querySelector(selector)!.getBoundingClientRect(),
  };
}

test("a lone control keeps its own width at the panel's start edge", () => {
  const { content, element } = shown(createElement(Button, null, "Reload"), ".di-btn");
  expect(element.left).toBeCloseTo(content.left, 0);
  expect(element.width).toBeLessThan(content.width / 2);
});

test("a field still fills the panel", () => {
  const { content, element } = shown(createElement(TextField, { id: "host", label: "Host" }), "input");
  expect(element.width).toBeGreaterThan(content.width * 0.9);
});
