import { afterEach, expect, test, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ComponentProps } from "react";
import "../../../styles/styles.css";
import { Button } from "../../actions/Button";
import { SignIn } from "./SignIn";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

const full = {
  kicker: "datAInsights",
  eyebrow: "Sealed workspace",
  title: "Sign in",
  lede: "The register opens once the key is verified.",
  restriction: "Access is restricted to authorised operators.",
  foot: "SSO and 2FA · End-to-end encrypted",
} satisfies Partial<ComponentProps<typeof SignIn>>;

function render(props: Partial<typeof full>) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <SignIn title={full.title} lede={full.lede} {...props}>
        <Button type="submit">Sign in</Button>
      </SignIn>,
    ),
  );
  const part = (selector: string) => host.querySelector(selector);
  const body = part(".di-login-body")!;
  const inner = body.getBoundingClientRect();
  const style = getComputedStyle(body);
  return {
    part,
    foot: () => [...host.querySelectorAll(".di-login-foot > li")].map((li) => li.textContent),
    // The space between the card's edge and its first and last content.
    top: () => part(".di-login-title")!.getBoundingClientRect().top - inner.top - parseFloat(style.paddingTop),
    bottom: () =>
      inner.bottom - parseFloat(style.paddingBottom) - part(".di-login-form")!.getBoundingClientRect().bottom,
  };
}

const without = (key: keyof typeof full): Partial<typeof full> =>
  Object.fromEntries(Object.entries(full).filter(([name]) => name !== key));

test("without the eyebrow the card opens with the title: no seal, no rule, no space before it", () => {
  const view = render(without("eyebrow"));
  expect(view.part(".di-eyebrow")).toBeNull();
  expect(Math.abs(view.top())).toBeLessThan(1);
  expect(view.part(".di-login-restrict")).not.toBeNull();
});

test("without the restriction the card ends with the fields, with no space after them", () => {
  const view = render(without("restriction"));
  expect(view.part(".di-login-restrict")).toBeNull();
  expect(Math.abs(view.bottom())).toBeLessThan(1);
  expect(view.part(".di-eyebrow")).not.toBeNull();
});

test("without the kicker the line under the card starts with the foot", () => {
  expect(render(without("kicker")).foot()).toEqual(["SSO and 2FA", "End-to-end encrypted"]);
});

test("without the foot the line under the card holds the kicker alone", () => {
  expect(render(without("foot")).foot()).toEqual(["datAInsights"]);
});

test("with none of them the card holds the title, the lede and the fields, and nothing is under it", () => {
  const view = render({});
  expect(view.part(".di-eyebrow")).toBeNull();
  expect(view.part(".di-login-restrict")).toBeNull();
  expect(view.part(".di-login-foot")).toBeNull();
  expect(Math.abs(view.top())).toBeLessThan(1);
  expect(Math.abs(view.bottom())).toBeLessThan(1);
  expect(view.part(".di-login-stack")!.lastElementChild).toBe(view.part(".di-login-card"));
});

test("with all of them the card keeps its lines and spacing", () => {
  const view = render(full);
  expect(view.part(".di-eyebrow")).not.toBeNull();
  expect(view.top()).toBeGreaterThan(0);
  expect(view.bottom()).toBeGreaterThan(0);
  expect(view.foot()).toEqual(["datAInsights", "SSO and 2FA", "End-to-end encrypted"]);
});

test("a field keeps its text while a list before it grows, and a foot may repeat a word", () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const page = (notes: string[]) => (
    <SignIn title="Sign in" lede="Enter your key." kicker="EU" foot={["EU", "2FA"]}>
      {notes.map((note) => (
        <p key={note}>{note}</p>
      ))}
      <input aria-label="Key" />
    </SignIn>
  );
  flushSync(() => root!.render(page([])));
  const field = host.querySelector("input")!;
  field.focus();
  flushSync(() => root!.render(page(["The key is wrong."])));
  expect(host.querySelector("input")).toBe(field);
  expect(document.activeElement).toBe(field);
  expect(errors).not.toHaveBeenCalled();
  errors.mockRestore();
});
