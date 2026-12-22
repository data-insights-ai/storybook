import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { ComboBox } from "./ComboBox";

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

function Code({
  start = "",
  disabled = false,
  emptyLabel,
}: {
  start?: string;
  disabled?: boolean;
  emptyLabel?: string;
}) {
  const [value, setValue] = useState(start);
  return (
    <ComboBox
      id="code"
      label="Code"
      toggleLabel="Show codes"
      emptyLabel={emptyLabel}
      disabled={disabled}
      suggestions={[
        { value: "NR-01", label: "Northern register" },
        { value: "SR-02", label: "Southern register" },
      ]}
      value={value}
      onValueChange={(next) => {
        setValue(next);
      }}
    />
  );
}

test("Escape on a closed list leaves the value alone", async () => {
  const input = show(<Code start="SR-02" />).querySelector("input")!;
  await userEvent.click(input);
  await userEvent.keyboard("{Escape}");
  expect(input.value).toBe("SR-02");
  await userEvent.clear(input);
  await userEvent.keyboard("own code{Escape}{Escape}");
  expect(input.value).toBe("own code");
});

test("a list open when the field is disabled stays closed when it is enabled again", async () => {
  const host = show(<Code />);
  await userEvent.click(host.querySelector("button")!);
  await expect.poll(() => document.querySelector("[role=listbox]")).not.toBeNull();
  flushSync(() => root!.render(<Code disabled />));
  flushSync(() => root!.render(<Code />));
  expect(host.querySelector("input")!.getAttribute("aria-expanded")).toBe("false");
});

test("the line for no match is a live region that stands before its text", async () => {
  const input = show(<Code emptyLabel="No code matches." />).querySelector("input")!;
  await userEvent.click(input);
  await userEvent.keyboard("reg");
  await expect.poll(() => document.querySelectorAll("[role=option]").length).toBe(2);
  const status = document.querySelector(".di-combobox-popover [role=status]");
  expect(status?.textContent).toBe("");
  await userEvent.keyboard("zz");
  await expect.poll(() => status?.textContent).toBe("No code matches.");
});
