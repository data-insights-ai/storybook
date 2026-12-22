import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../../styles/styles.css";
import { CodeBlock } from "./CodeBlock";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  root = undefined;
  document.body.replaceChildren();
});

function show(ui: ReactNode, width = 480) {
  if (!root) {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = `${width}px`;
    root = createRoot(host);
  }
  flushSync(() => root!.render(ui));
}

const one = (selector: string) => document.querySelector<HTMLElement>(selector)!;

test("a wrapped line hangs two characters in from its indent, indented by tabs too", () => {
  show(<CodeBlock label="Configuration">{`\t\t\t\t${"value ".repeat(40)}`}</CodeBlock>, 320);
  const text = document.createTreeWalker(one(".di-codeblock-line"), NodeFilter.SHOW_TEXT).nextNode()!;
  const left = (at: number) => {
    const range = document.createRange();
    range.setStart(text, at);
    range.setEnd(text, at + 1);
    return range.getBoundingClientRect();
  };
  const first = left(4);
  let at = 5;
  while (left(at).top < first.bottom - 1) at++;
  const ch = left(5).left - first.left;
  expect(left(at).left - first.left).toBeCloseTo(2 * ch, 0);
});

test("a log that receives its first long line fades at the edge that hides it", async () => {
  const log = (last: string) => (
    <CodeBlock label="Log" variant="log">
      {[...Array.from({ length: 80 }, (_, i) => `09:12:${i} ok`), last].join("\n")}
    </CodeBlock>
  );
  show(log("short"));
  // As where scrollbars lie over the content: a bar that appears would resize the box and hide a missing measure.
  one("pre").style.scrollbarWidth = "none";
  await new Promise((done) => setTimeout(done, 100));
  expect(document.querySelector(".is-more-end")).toBeNull();
  show(log("long ".repeat(80)));
  await expect.poll(() => document.querySelector(".is-more-end")).not.toBeNull();
});

test("code reads left to right on a page that does not", () => {
  document.body.dir = "rtl";
  show(<CodeBlock label="Raw record">{`{"host": "feed"}`}</CodeBlock>);
  expect(getComputedStyle(one("pre")).direction).toBe("ltr");
  document.body.removeAttribute("dir");
});
