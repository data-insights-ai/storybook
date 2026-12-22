import { useSyncExternalStore } from "react";

/** What an on-screen keyboard leaves of the window, as `useKeyboardInset` reads it. */
export type KeyboardInset = {
  /** An on-screen keyboard is in. */
  open: boolean;
  /** How much of the window, from its bottom edge, the keyboard covers, in px; 0 without one. */
  inset: number;
  /** Where the part the reader sees starts, from the window's top (iOS moves it down to show a field), in px. */
  top: number;
  /** How tall that part is, in px. */
  height: number;
};

/** An on-screen keyboard takes at least this much of the visual viewport; less is the browser's bars coming and going. */
const keyboardMin = 150;

/** Input types that take typing, and so bring an on-screen keyboard. */
const typed = new Set(["text", "search", "email", "url", "tel", "password", "number"]);

const closed: KeyboardInset = { open: false, inset: 0, top: 0, height: 0 };
const listeners = new Set<() => void>();
let state = closed;
let stop: (() => void) | undefined;
/** The screen's width in CSS px the visible part was last measured at; turning the phone changes it, a zoom does not. */
let across = 0;
/** The tallest the visible part was at that width without a keyboard. */
let tallest = 0;

/** Whether the focused element takes typing, so an on-screen keyboard can be in. */
function writing() {
  const field = document.activeElement;
  if (field instanceof HTMLElement && field.inputMode === "none") return false;
  if (field instanceof HTMLTextAreaElement) return !field.readOnly;
  if (field instanceof HTMLInputElement) return typed.has(field.type) && !field.readOnly;
  return field instanceof HTMLElement && field.isContentEditable;
}

/**
 * A Home Screen app, whose window iOS shrinks with the keyboard; an app installed on a desktop has a mouse and a window
 * its reader sizes. Without a manifest only Safari's own property tells the app: its display mode stays "browser".
 */
function standalone() {
  if ((navigator as Navigator & { standalone?: boolean }).standalone) return true;
  return window.matchMedia("(display-mode: standalone)").matches && window.matchMedia("(pointer: coarse)").matches;
}

/** The element that scrolls around `el`: a dialog's body, a feed, or else the page. */
function frameOf(el: Element): Element | null {
  for (let at = el.parentElement; at; at = at.parentElement)
    if (/(auto|scroll)/.test(getComputedStyle(at).overflowY)) return at;
  return null;
}

/**
 * The field the keyboard writes into, scrolled into the part the reader sees: with its form (Save and Cancel too)
 * where the form fits the frame that scrolls around it, else the field alone. A form taller than its frame, scrolled
 * into view, shows its top and leaves a field further down under a dialog's footer or the keyboard. The frame's
 * scroll padding keeps the field clear of a bar pinned in it (the unsaved-changes bar).
 */
function showFocusedField(viewport: VisualViewport) {
  const field = document.activeElement;
  if (!writing() || !(field instanceof HTMLElement)) return;
  const form = field.closest("form");
  // The room the form has: its frame's, within the part the reader sees, less what the frame keeps clear for a bar.
  const frame = frameOf(field);
  const pad = getComputedStyle(frame ?? document.documentElement);
  const room =
    Math.min(frame?.clientHeight ?? Infinity, viewport.height) -
    (parseFloat(pad.scrollPaddingTop) || 0) -
    (parseFloat(pad.scrollPaddingBottom) || 0);
  (form && form.getBoundingClientRect().height <= room ? form : field).scrollIntoView({ block: "nearest" });
}

/**
 * The keyboard is in while a field that takes typing is focused and the visible part is shorter than the tallest it
 * was at this width by more than a browser bar. A browser tab keeps its window's height under a keyboard, so there
 * the tallest is never more than the window: a desktop window made shorter while typing is no keyboard. In a Home
 * Screen app on iOS the window's height is no measure: it shrinks with the keyboard too. iOS 26 can leave the
 * visible part short (and moved down) after the keyboard went (WebKit bug 297779), which the focus rules out.
 * A Home Screen app has the whole screen for a moment as it starts, then loses the status bar's part: a loss smaller
 * than a keyboard is its new height.
 *
 * Turning the phone starts the tallest anew from the visible part. Only a turn while typing outside a Home Screen app
 * starts from the window's height, which a browser tab keeps whole under a keyboard, so a keyboard that stays in
 * through the turn stays counted. Without typing, the window's height would make a part that iOS 26 left short count
 * as a keyboard at the next focus; in a Home Screen app the window is as short as the visible part.
 */
function follow(viewport: VisualViewport) {
  const root = document.documentElement;
  const zoomed = viewport.scale > 1.01;
  const width = Math.round(viewport.width * viewport.scale);
  const typing = writing();
  if (width !== across) {
    across = width;
    tallest = Math.max(viewport.height, typing && !standalone() ? window.innerHeight : 0);
  }
  const settled = standalone() && viewport.height > tallest - keyboardMin;
  if (!typing && !zoomed) tallest = settled ? viewport.height : Math.max(tallest, viewport.height);
  const whole = standalone() ? tallest : Math.min(tallest, window.innerHeight);
  const open = typing && !zoomed && viewport.height < whole - keyboardMin;
  const inset = open ? Math.max(0, Math.round(whole - viewport.offsetTop - viewport.height)) : 0;
  const next = { open, inset, top: Math.round(viewport.offsetTop), height: Math.round(viewport.height) };
  root.style.setProperty("--di-keyboard-inset", `${next.inset}px`);
  root.style.setProperty("--di-visible-top", `${next.top}px`);
  root.style.setProperty("--di-visible-height", `${next.height}px`);
  root.toggleAttribute("data-keyboard", open);
  if (open && !state.open) requestAnimationFrame(() => showFocusedField(viewport));
  if (next.open === state.open && next.inset === state.inset && next.top === state.top && next.height === state.height)
    return;
  state = next;
  for (const listener of listeners) listener();
}

function start() {
  const viewport = window.visualViewport;
  if (!viewport) return undefined;
  const update = () => follow(viewport);
  // Focus moves before the keyboard does; the resize that follows decides.
  let frame = 0;
  const refocus = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  };
  update();
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  document.addEventListener("focusin", refocus);
  document.addEventListener("focusout", refocus);
  return () => {
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
    document.removeEventListener("focusin", refocus);
    document.removeEventListener("focusout", refocus);
    cancelAnimationFrame(frame);
    const root = document.documentElement;
    for (const name of ["--di-keyboard-inset", "--di-visible-top", "--di-visible-height"])
      root.style.removeProperty(name);
    root.removeAttribute("data-keyboard");
    state = closed;
    across = 0;
  };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) stop = start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stop?.();
      stop = undefined;
    }
  };
}

/**
 * Follows an on-screen keyboard while any component uses it, and returns
 * what it leaves of the window.
 *
 * A keyboard lays itself over the page: iOS always, Android with
 * `interactive-widget=resizes-visual` in the viewport meta, which a product
 * sets so its layout does not jump when the keyboard comes in. Only the part
 * the reader sees (the visual viewport) gets shorter, and iOS moves it down
 * to show the focused field. On the root this keeps `--di-keyboard-inset`
 * (what the keyboard covers from the window's bottom edge, 0 without one),
 * `--di-visible-top` and `--di-visible-height` (the part the reader sees),
 * and `data-keyboard` while one is in; and when it comes in, the focused
 * field is scrolled into that part: with its form where the form fits the
 * frame that scrolls around it, else alone, so a field in a tall form does
 * not end under a dialog's footer.
 *
 * The keyboard is in while a field that takes typing is focused (a
 * textarea, a text-like input, contenteditable) and the visual viewport is
 * shorter than the tallest it was at this width by more than 150px; the
 * inset is measured from that tallest height, in a browser tab never more
 * than the window's, so a window made shorter on a desktop is no keyboard.
 * Turning the phone measures it anew from the visual viewport; only a turn
 * while typing in a browser tab starts from the window's height, which a tab
 * keeps whole under the keyboard, never in a Home Screen app, whose window
 * iOS shrinks with it. A pinch-zoomed page has no keyboard.
 *
 * `Dialog` and the unsaved-changes bar (`Toolbar sticky="bottom"`) use it
 * themselves: a sheet is as tall as the part the reader sees and its footer
 * stays above the keyboard. A product calls it once in its shell for its
 * own bars, such as a composer, and pads them by `--di-keyboard-inset`.
 */
export function useKeyboardInset(): KeyboardInset {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => closed,
  );
}
