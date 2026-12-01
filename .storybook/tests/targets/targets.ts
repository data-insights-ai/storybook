import { shown } from "../../../src/checks/surfaces";
import { describe } from "../surfaces/paint";

/**
 * On a touch screen every control is a target of at least `--di-target`
 * (44px) square, in every density. The hit area may reach past what is
 * drawn: a control's own box, a `::before` or `::after` laid over it, and
 * the label that activates it all count.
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

type Box = { left: number; top: number; right: number; bottom: number };

const union = (a: Box, b: Box): Box => ({
  left: Math.min(a.left, b.left),
  top: Math.min(a.top, b.top),
  right: Math.max(a.right, b.right),
  bottom: Math.max(a.bottom, b.bottom),
});

/** A pseudo-element laid over the control that takes the pointer: its box, from the control's own. */
function pseudoBox(el: Element, which: "::before" | "::after", own: DOMRect): Box | null {
  const style = getComputedStyle(el, which);
  if (style.content === "none" || style.content === "normal" || style.display === "none") return null;
  if (style.pointerEvents === "none" || !/absolute|fixed/.test(style.position)) return null;
  const width = parseFloat(style.width);
  const height = parseFloat(style.height);
  if (!(width > 0 && height > 0)) return null;
  const left = own.left + (parseFloat(style.left) || 0);
  const top = own.top + (parseFloat(style.top) || 0);
  return { left, top, right: left + width, bottom: top + height };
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

function hitArea(el: HTMLElement): Box {
  const own = el.getBoundingClientRect();
  let box: Box = own;
  for (const which of ["::before", "::after"] as const) {
    const pseudo = pseudoBox(el, which, own);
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
    const box = hitArea(el);
    const width = box.right - box.left;
    const height = box.bottom - box.top;
    if (width + TOLERANCE < target || height + TOLERANCE < target)
      findings.push(
        `${describe(el)} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30)}" ${Math.round(width)}×${Math.round(height)}px`,
      );
  }
  return findings;
}
