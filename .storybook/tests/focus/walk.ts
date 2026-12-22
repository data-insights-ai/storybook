import { userEvent } from "vitest/browser";
import { shown } from "../../../src/checks/surfaces";
import { describe } from "../surfaces/paint";
import { ringFindings, type RingFinding } from "./findings";

const COMPOSITE =
  "[role=menu], [role=menubar], [role=listbox], [role=tablist], [role=radiogroup], [role=grid], [role=tree]";
/* The walk ends where the page does; this only stops a page that keeps adding stops, and says so. */
const MAX_TABS = 500;
const TABBABLE =
  "a[href], button:enabled, input:enabled:not([type=hidden]), select:enabled, textarea:enabled, summary, [tabindex='0']";
const MAX_ARROWS = 5;

const settled = async () => {
  const running = document
    .getAnimations()
    .filter((animation) => animation.playState === "running" && animation.effect?.getTiming().iterations !== Infinity);
  await Promise.race([
    Promise.all(running.map((animation) => animation.finished.catch(() => undefined))),
    new Promise((done) => setTimeout(done, 400)),
  ]);
  // A Base UI guard hands focus on in the next frame; a busy runner read the guard itself before then.
  for (let frame = 0; frame < 10 && document.activeElement?.matches("[data-base-ui-focus-guard]"); frame++)
    await new Promise((done) => requestAnimationFrame(done));
};

/**
 * Where Tab starts: inside the open modal, which keeps focus, or at the top
 * of the page. A Base UI modal keeps focus with guards rather than
 * `aria-modal`, so an open dialog role counts as one too.
 */
const scope = () =>
  document.querySelector("dialog:modal") ??
  [...document.querySelectorAll("[aria-modal='true']:not(dialog), [role=dialog][data-open]:not(dialog)")]
    .reverse()
    .find((el) => el.getClientRects().length > 0) ??
  document.body;

/*
 * The last stop in the page, kept after everything (a popup portalled later too). Tab past the story's last control
 * lands here instead of leaving the frame: out of the frame, the keys went to whichever frame the runner had focused
 * next, which could be one it was removing ("Frame was detached").
 */
const lastStop = () => {
  const stop = document.createElement("span");
  stop.tabIndex = 0;
  stop.setAttribute("aria-hidden", "true");
  return stop;
};

/**
 * Tab through the story with the real keyboard, as a person would, and step
 * with the arrows through each menu, list, tab row, radio group and grid
 * the Tab lands in, so the open popups and dialogs are walked too.
 */
export async function walkFocus(): Promise<RingFinding[]> {
  const seen = new Set<string>();
  const composites = new Set<Element>();
  const found = new Map<string, RingFinding>();
  const stop = lastStop();
  const press = async (key: string) => {
    if (stop !== document.activeElement) document.body.append(stop);
    await userEvent.keyboard(key);
  };

  const visit = async (): Promise<"new" | "seen" | "left"> => {
    await settled();
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused === stop || !document.hasFocus()) return "left";
    const pointed = focused.getAttribute("aria-activedescendant");
    const target = pointed ? document.getElementById(pointed) : null;
    const key = `${elementKey(focused)}|${target ? elementKey(target) : ""}`;
    if (seen.has(key)) return "seen";
    seen.add(key);
    // A browser scrolls the control Tab lands on into view; a frame the runner never paints defers that.
    focused.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (focused.matches(":focus-visible"))
      for (const finding of ringFindings(focused)) found.set(JSON.stringify(finding), finding);
    return "new";
  };

  const arrows = async () => {
    const focused = document.activeElement;
    const composite = focused?.matches("[role=combobox]") ? focused : focused?.closest(COMPOSITE);
    if (!composite || composites.has(composite)) return;
    composites.add(composite);
    const key =
      composite.matches("[role=tablist], [role=menubar]") || composite.getAttribute("aria-orientation") === "horizontal"
        ? "{ArrowRight}"
        : "{ArrowDown}";
    for (let i = 0; i < MAX_ARROWS; i++) {
      await press(key);
      if ((await visit()) !== "new") break;
    }
  };

  const tabs = async () => {
    for (let i = 0; i < MAX_TABS; i++) {
      await press("{Tab}");
      if ((await visit()) !== "new") return;
      await arrows();
    }
    found.set("limit", { control: "the page", check: "unwalked", detail: `more than ${MAX_TABS} tab stops` });
  };

  if (document.activeElement && document.activeElement !== document.body) {
    await visit();
    await arrows();
    await tabs();
  }
  const start = document.createElement("span");
  start.tabIndex = -1;
  scope().prepend(start);
  window.focus();
  start.focus();
  await press("{Tab}");
  start.remove();
  if ((await visit()) === "new") {
    await arrows();
    await tabs();
  }
  stop.remove();
  const missed =
    seen.size === 0
      ? [...document.querySelectorAll(TABBABLE)].find(
          (el) =>
            scope().contains(el) && shown(el) && !el.matches("[tabindex='-1'], [aria-disabled=true], [data-disabled]"),
        )
      : undefined;
  if (missed)
    found.set("missed", { control: describe(missed), check: "unwalked", detail: "Tab never reached a control" });
  return [...found.values()];
}

const ids = new WeakMap<Element, number>();
let next = 0;
function elementKey(el: Element) {
  if (!ids.has(el)) ids.set(el, next++);
  return String(ids.get(el));
}
