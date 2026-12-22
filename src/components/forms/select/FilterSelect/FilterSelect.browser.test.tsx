import { afterEach, expect, test } from "vitest";
import type { ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { FilterSelect } from "./FilterSelect";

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

test("a value that is no option any more is named, not shown as everything", () => {
  const host = show(
    <FilterSelect
      id="role"
      label="Role"
      all="All roles"
      value="auditor"
      options={[{ value: "admin", label: "Administrator" }]}
      onChange={() => {}}
    />,
  );
  expect(host.querySelector("#role")!.textContent).toBe("Role: auditor");
});
