import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { QuantityField } from "./QuantityField";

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

type Props = Partial<Parameters<typeof QuantityField>[0]>;

function Seats({ value: start = 2, ...props }: Props) {
  const [value, setValue] = useState(start);
  return (
    <QuantityField
      id="seats"
      label="Seats"
      decrementLabel="One fewer"
      incrementLabel="One more"
      invalidHint="Enter a whole number."
      max={20}
      value={value}
      onChange={setValue}
      {...props}
    />
  );
}

const parts = (host: HTMLElement) => ({
  input: host.querySelector("input")!,
  fewer: host.querySelector<HTMLButtonElement>("[aria-label='One fewer']")!,
  more: host.querySelector<HTMLButtonElement>("[aria-label='One more']")!,
});

test("a negative whole number is valid where min allows it", async () => {
  const { input, fewer } = parts(show(<Seats min={-10} value={0} />));
  await userEvent.click(fewer);
  expect(input.value).toBe("-1");
  expect(input.hasAttribute("aria-invalid")).toBe(false);
  await userEvent.fill(input, "-5");
  expect(input.getAttribute("aria-valuenow")).toBe("-5");
});

test("a value that is no number stands empty and invalid, and a step starts at min", async () => {
  const { input, more } = parts(show(<Seats value={NaN} />));
  expect(input.value).toBe("");
  expect(input.getAttribute("aria-invalid")).toBe("true");
  await userEvent.click(more);
  expect(input.value).toBe("1");
});

test("Enter does not submit the last valid value over invalid text", async () => {
  let submitted = 0;
  const { input } = parts(
    show(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitted += 1;
        }}
      >
        <Seats />
      </form>,
    ),
  );
  await userEvent.fill(input, "99");
  await userEvent.keyboard("{Enter}");
  expect(submitted).toBe(0);
  await userEvent.fill(input, "9");
  await userEvent.keyboard("{Enter}");
  expect(submitted).toBe(1);
});

test("an arrow at the limit repairs invalid text", async () => {
  const { input } = parts(show(<Seats value={20} />));
  await userEvent.fill(input, "99");
  await userEvent.keyboard("{ArrowUp}");
  expect(input.value).toBe("20");
});

test("the step that reaches a limit keeps its focus and says it is off", async () => {
  const { fewer } = parts(show(<Seats />));
  fewer.focus();
  await userEvent.keyboard("{Enter}{Enter}");
  expect(document.activeElement).toBe(fewer);
  expect(fewer.disabled).toBe(false);
  expect(fewer.getAttribute("aria-disabled")).toBe("true");
});

test("a long hint wraps inside a narrow column", () => {
  const host = show(
    <Seats hint="Jeder Platz wird ab dem ersten Tag des Monats berechnet, in dem er vergeben wird." />,
    "200px",
  );
  expect(host.querySelector(".di-quantity")!.getBoundingClientRect().width).toBeLessThanOrEqual(200);
});

test("right to left, the outer edges keep their line and their corners", () => {
  const host = show(<Seats />);
  host.dir = "rtl";
  const style = getComputedStyle(parts(host).fewer);
  expect(style.borderRightWidth).toBe("1px");
  expect(parseFloat(style.borderTopRightRadius)).toBeGreaterThan(0);
  expect(style.borderLeftWidth).toBe("0px");
});
