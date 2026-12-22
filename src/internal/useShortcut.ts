import { useEffect, useInsertionEffect, useRef } from "react";

// Choices (radios, checkboxes, a segmented control) take no typed text, so a
// shortcut still fires while one of them holds focus.
const choices = new Set(["radio", "checkbox", "button", "submit", "reset", "range", "color"]);

export function editable(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target.closest("textarea, select") !== null) return true;
  const input = target.closest("input");
  return input !== null && !choices.has(input.type);
}

/** What opens over the page and has keys of its own: a menu, a list of options, a flyout, a date popover, a drawer. */
const popups = '[role="menu"], [role="listbox"], [popover], [data-base-ui-portal]';

export function blockedByDialog() {
  return document.querySelector('dialog[open], [aria-modal="true"]:not(dialog)') !== null;
}

/** Whether a page's single key is the page's to answer: nothing held or used already, no typing, no popup, no dialog. */
export function reachesPage(event: KeyboardEvent) {
  if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented || editable(event.target)) return false;
  return !(event.target instanceof Element && event.target.closest(popups)) && !blockedByDialog();
}

/**
 * A single-key shortcut for a page's frequent action: `/` focuses the
 * search, `n` starts a new entry, `e` edits or exports. It never fires
 * while the reader types in a field, with a modifier held, from inside an
 * open menu or another popup, or while a dialog is open. Show the key beside the control (`SearchField`'s
 * `shortcut`, a `Kbd`) so the shortcut is discoverable.
 */
export function useShortcut(key: string | false, action: () => void) {
  const latest = useRef(action);
  useInsertionEffect(() => {
    latest.current = action;
  });

  useEffect(() => {
    if (key === false) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== key || !reachesPage(event)) return;
      event.preventDefault();
      latest.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [key]);
}
