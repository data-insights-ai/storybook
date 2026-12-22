import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import { page } from "vitest/browser";
import "../../../styles/styles.css";
import { ResourcePath } from "./ResourcePath";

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

test("the parts of a path are read as words of their own", async () => {
  show(
    <h2>
      <ResourcePath segments={[{ label: "Organization" }, { label: "Workspace" }, { label: "Report" }]} />
    </h2>,
  );
  await expect.element(page.getByRole("heading", { name: "Organization Workspace Report" })).toBeVisible();
});
