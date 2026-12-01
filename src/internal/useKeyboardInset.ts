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

/** Below this share of the window the visible part has a keyboard in it, not a browser bar that went away. */
const keyboardShare = 0.75;

const closed: KeyboardInset = { open: false, inset: 0, top: 0, height: 0 };
const listeners = new Set<() => void>();
let state = closed;
let stop: (() => void) | undefined;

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
  const writes =
    field instanceof HTMLTextAreaElement ||
    field instanceof HTMLInputElement ||
    (field instanceof HTMLElement && field.isContentEditable);
  if (!writes) return;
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

function follow(viewport: VisualViewport) {
  const root = document.documentElement;
  const zoomed = viewport.scale > 1.01;
  const open = !zoomed && viewport.height < window.innerHeight * keyboardShare;
  const inset = open ? Math.max(0, Math.round(window.innerHeight - viewport.offsetTop - viewport.height)) : 0;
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
  update();
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  return () => {
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
    const root = document.documentElement;
    for (const name of ["--di-keyboard-inset", "--di-visible-top", "--di-visible-height"])
      root.style.removeProperty(name);
    root.removeAttribute("data-keyboard");
    state = closed;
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
