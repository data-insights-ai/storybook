import { afterEach, expect, test, vi } from "vitest";
import { cdp, userEvent } from "vitest/browser";
import { useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { DateField } from "../DateField";
import { TimeField } from "../TimeField";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function show(node: ReactNode, dir = "ltr") {
  const host = document.createElement("div");
  host.dir = dir;
  host.style.width = "320px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
}

function Day({ start = "", locale = "de-DE", ...rest }: { start?: string; locale?: string; disabled?: boolean }) {
  const [value, setValue] = useState(start);
  const change = (next: string) => {
    emitted.push(next);
    setValue(next);
  };
  return <DateField id="day" label="Day" name="day" locale={locale} value={value} onChange={change} {...rest} />;
}

function Clock() {
  const [value, setValue] = useState("");
  return <TimeField id="time" label="Time" name="time" locale="de-DE" value={value} onChange={setValue} />;
}

let emitted: string[] = [];
const segments = () => [...document.querySelectorAll<HTMLElement>('[role="spinbutton"]')];
const held = () => document.querySelector<HTMLInputElement>('input[type="hidden"]')!.value;

async function type(keys: string) {
  emitted = [];
  segments()[0].focus();
  await userEvent.keyboard(keys);
}

test.each([
  ["de-DE", "", "29022028", "2028-02-29"],
  ["en-US", "", "02292028", "2028-02-29"],
  ["de-DE", "2024-02-29", "29022028", "2028-02-29"],
  ["de-DE", "2026-02-15", "31032026", "2026-03-31"],
  ["de-DE", "2026-04-10", "31122026", "2026-12-31"],
  ["en-US", "2026-03-31", "02282026", "2026-02-28"],
  ["de-DE", "", "1.2.2026", "2026-02-01"],
  ["de-DE", "", "01.02.2026", "2026-02-01"],
  ["de-DE", "", "1..2.2026", "2026-02-01"],
  ["en-GB", "", "//1/2/2026", "2026-02-01"],
])("%s, holding %j: typing %s gives %s", async (locale, start, keys, day) => {
  show(<Day locale={locale} start={start} />);
  await type(keys);
  await expect.poll(held).toBe(day);
});

test("a day its month does not have is never handed on; it is brought into the month once the day is whole", async () => {
  show(<Day />);
  await type("31022026");
  await expect.poll(held).toBe("2026-02-28");
  for (const day of emitted.filter(Boolean)) expect(new Date(`${day}T00:00Z`).toISOString().slice(0, 10)).toBe(day);
});

test("a day too long for a month typed alone is brought into it when the field is left", async () => {
  show(<Day start="2026-03-31" />);
  segments()[1].focus();
  await userEvent.keyboard("02");
  await expect.poll(held).toBe("");
  segments()[2].blur();
  await expect.poll(held).toBe("2026-02-28");
});

test("a colon after one digit of the hour moves to the minutes", async () => {
  show(<Clock />);
  await type("1:30");
  await expect.poll(held).toBe("01:30");
});

test("a disabled field is not sent with its form", () => {
  show(
    <form>
      <Day start="2026-10-29" disabled />
    </form>,
  );
  expect(new FormData(document.querySelector("form")!).has("day")).toBe(false);
});

test("Enter submits the form with the typed day, unless its submit button is disabled", async () => {
  const sent = vi.fn();
  const form = (disabled: boolean) => (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        sent(new FormData(event.currentTarget).get("day"));
      }}
    >
      <Day start="2026-03-31" />
      <button disabled={disabled}>Save</button>
    </form>
  );
  show(form(true));
  await type("{Enter}");
  expect(sent).not.toHaveBeenCalled();
  flushSync(() => root!.render(form(false)));
  segments()[1].focus();
  await userEvent.keyboard("02{Enter}");
  expect(sent).toHaveBeenCalledExactlyOnceWith("2026-02-28");
});

test("a click on the label focuses the first segment", async () => {
  show(<Day />);
  await userEvent.click(document.querySelector(".di-field-label")!);
  expect(document.activeElement).toBe(segments()[0]);
});

test("right to left, the left arrow moves to the segment on the left", async () => {
  show(<Day start="2026-10-29" />, "rtl");
  const [first, second] = segments();
  expect(second.getBoundingClientRect().left).toBeLessThan(first.getBoundingClientRect().left);
  first.focus();
  await userEvent.keyboard("{ArrowLeft}");
  expect(document.activeElement).toBe(second);
});

test("the segments' row is as tall as the field, so a finger's target is not cut", () => {
  show(<Day />);
  const control = document.querySelector(".di-date-control")!;
  expect(document.querySelector(".di-date-input")!.getBoundingClientRect().height).toBe(control.clientHeight);
});

test("a disabled fieldset switches the segments off, and on again", async () => {
  const draw = (disabled: boolean) => (
    <fieldset disabled={disabled}>
      <Day start="2026-04-10" />
    </fieldset>
  );
  show(draw(true));
  expect(segments().map((segment) => [segment.isContentEditable, segment.tabIndex])).toEqual(
    segments().map(() => [false, -1]),
  );
  flushSync(() => root!.render(draw(false)));
  await expect.poll(() => segments()[0].isContentEditable).toBe(true);
});

test("in the first legend of a disabled fieldset the segments stay usable", () => {
  show(
    <fieldset disabled>
      <legend>
        <Day start="2026-04-10" />
      </legend>
    </fieldset>,
  );
  expect(segments()[0].isContentEditable).toBe(true);
});

/** What a keyboard that composes sends: the whole word so far at each key, then the word. */
async function compose(...states: string[]) {
  const session = cdp() as unknown as { send: (method: string, params: object) => Promise<unknown> };
  for (const text of states)
    await session.send("Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length });
  await session.send("Input.insertText", { text: states.at(-1) });
}

test("a keyboard that composes leaves no letter of its own in a segment", async () => {
  show(<Clock />);
  segments()[0].focus();
  await compose("1", "17");
  await expect.poll(() => segments().map((segment) => segment.textContent)).toEqual(["17", "––"]);
  expect(document.activeElement).toBe(segments()[1]);
});
