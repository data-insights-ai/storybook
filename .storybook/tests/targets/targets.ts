import { shown } from "../../../src/checks/surfaces";
import { unclipped } from "../focus/clip";
import type { Box } from "../focus/ring";
import { pseudoBox } from "../pseudoBox";
import { describe } from "../surfaces/paint";

/**
 * On a touch screen every control is a target of at least `--di-target`
 * (44px) square, in every density. The hit area may reach past what is
 * drawn: a control's own box, a `::before` or `::after` laid over it, and
 * the label that activates it all count. What a box with a hidden overflow
 * cuts off takes no finger.
 *
 * WCAG 2.5.5 exempts a link inside a sentence, whose size the text sets;
 * so does this check.
 */
const CONTROL = [
  "button",
  "a[href]",
  "input:not([type=hidden])",
  "select",
  "textarea",
  "summary",
  ...[
    "button",
    "link",
    "tab",
    "menuitem",
    "menuitemradio",
    "menuitemcheckbox",
    "option",
    "radio",
    "checkbox",
    "switch",
    "slider",
    "spinbutton",
    "combobox",
  ].map((role) => `[role=${role}]`),
].join(", ");

const TOLERANCE = 0.5;

const union = (a: Box, b: Box): Box => ({
  left: Math.min(a.left, b.left),
  top: Math.min(a.top, b.top),
  right: Math.max(a.right, b.right),
  bottom: Math.max(a.bottom, b.bottom),
});

/** The part of a pseudo-element laid over the control that takes the pointer: what the control and the boxes round it do not cut away. */
function reach(el: Element, which: "::before" | "::after", cutBy: Element[]): Box | null {
  const style = getComputedStyle(el, which);
  if (style.content === "none" || style.content === "normal" || style.display === "none") return null;
  if (style.pointerEvents === "none" || style.position !== "absolute") return null;
  const box = unclipped(pseudoBox(el, which), el, cutBy);
  return box.right > box.left && box.bottom > box.top ? box : null;
}

/** A link set in running text: its line sets its size. */
function inSentence(el: Element): boolean {
  if (!el.matches("a[href]") || getComputedStyle(el).display !== "inline") return false;
  const parent = el.parentElement;
  if (!parent) return false;
  return [...parent.childNodes].some(
    (node) => node !== el && node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
  );
}

function disabled(el: Element): boolean {
  return el.matches(":disabled, [aria-disabled=true], [data-disabled]");
}

function hitArea(el: HTMLElement, cutBy: Element[]): Box {
  const own = el.getBoundingClientRect();
  let box: Box = own;
  for (const which of ["::before", "::after"] as const) {
    const pseudo = reach(el, which, cutBy);
    if (pseudo) box = union(box, pseudo);
  }
  const labels =
    el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement
      ? el.labels
      : null;
  for (const label of labels ?? []) if (shown(label)) box = union(box, label.getBoundingClientRect());
  return box;
}

export function targetFindings(root: Element): string[] {
  const target = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--di-target"));
  const findings: string[] = [];
  for (const el of root.querySelectorAll<HTMLElement>(CONTROL)) {
    if (disabled(el) || inSentence(el) || !shown(el)) continue;
    const cutBy: Element[] = [];
    const box = hitArea(el, cutBy);
    const width = box.right - box.left;
    const height = box.bottom - box.top;
    if (width + TOLERANCE < target || height + TOLERANCE < target)
      findings.push(
        `${describe(el)} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30)}" ${Math.round(width)}×${Math.round(height)}px${cutBy.length ? `, cut by ${cutBy.map(describe).join(" and ")}` : ""}`,
      );
  }
  return findings;
}
