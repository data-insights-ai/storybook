import { afterEach, expect, test, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import { Button } from "./Button";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function link(node: ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
  return host.querySelector("a")!;
}

test.each([{ disabled: true }, { loading: true }, { "aria-disabled": true }])(
  "a blocked link (%o) has no address and runs no handler",
  (blocked) => {
    const press = vi.fn();
    const handlers = { onClick: press, onPointerDown: press, onKeyDown: press };
    for (const target of [{ href: "#to" }, { render: <a href="#routed">Export</a> }]) {
      const el = link(
        <Button {...target} {...blocked} {...handlers}>
          Export
        </Button>,
      );
      el.click();
      el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      el.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Enter" }));
      expect(press).not.toHaveBeenCalled();
      expect(el.hasAttribute("href")).toBe(false);
      expect(el.getAttribute("aria-disabled")).toBe("true");
      expect(el.getAttribute("role")).toBe("link");
      root!.unmount();
    }
  },
);

test("a link keeps the role it is given", () => {
  expect(
    link(
      <Button href="#to" role="menuitem">
        Export
      </Button>,
    ).getAttribute("role"),
  ).toBe("menuitem");
});
