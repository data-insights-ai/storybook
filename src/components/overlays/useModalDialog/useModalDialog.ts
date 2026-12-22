import { useEffect, useInsertionEffect, useRef, type RefObject } from "react";
import { takePress } from "../../../internal/lastPress";
import { keepScrollbarGap } from "../../../internal/scrollbarGap";
import { holdModal } from "../../../internal/openModals";
import { focusFirstField } from "../../../internal/shortcutKeys";

/**
 * Opens and closes a native modal `<dialog>` with `open`, and returns focus
 * to what opened it when it closes or is removed outright: browsers restore
 * focus on `close()`, but not when the product unmounts the dialog. What
 * opened it is the control just pressed (Safari focuses no button on a
 * click), else what had the focus.
 *
 * On open, focus goes to the element marked `data-autofocus` (the Cancel of
 * a question), else to the first field; with neither, or with `start` at
 * `title`, to the element `fallback` selects (a dialog's title), rather
 * than to the close button. Without `start`, a bottom sheet on a touch
 * screen starts on its title (`leadOf`). `closings` counts the times the
 * browser closed it on its own: with `open` still true it opens again.
 */
export function useModalDialog(
  ref: RefObject<HTMLDialogElement | null>,
  open: boolean,
  fallback?: string,
  start?: "field" | "title",
  closings = 0,
) {
  const opener = useRef<HTMLElement | null>(null);
  const shown = useRef(false);
  // Read before any layout or passive effect: by then the content may already
  // have moved focus into the dialog. Kept until the next open, so a second
  // effect pass in StrictMode still finds it.
  useInsertionEffect(() => {
    if (open && !shown.current) {
      const pressed = takePress();
      const active = document.activeElement;
      // A row never takes the focus, and a menu's item is gone with its menu.
      if (pressed?.isConnected && !pressed.matches("tr")) opener.current = pressed;
      else opener.current = active instanceof HTMLElement && active !== document.body ? active : null;
    }
    shown.current = open;
  }, [ref, open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      keepScrollbarGap();
      dialog.showModal();
      const marked = dialog.querySelector<HTMLElement>("[data-autofocus]");
      if (marked) marked.focus({ preventScroll: true });
      else if (!(leadOf(dialog, start) === "field" && focusFirstField(dialog)) && fallback)
        dialog.querySelector<HTMLElement>(fallback)?.focus({ preventScroll: true });
    }
    if (!open) {
      if (dialog.open) dialog.close();
      returnFocus(opener, dialog);
      opener.current = null;
    }
  }, [ref, open, fallback, start, closings]);

  useEffect(() => (open && ref.current ? holdModal(ref.current) : undefined), [ref, open]);

  useEffect(() => {
    const dialog = ref.current;
    return () => returnFocus(opener, dialog);
  }, [ref]);
}

/**
 * Where the focus lands with nothing marked: `start` where given, else the
 * first field, except in a bottom sheet on a touch screen. A field focused
 * there raises the keyboard over the choices the sheet was opened for (a
 * picker's search above its list); the title leaves the reader to tap the
 * field when they want to type.
 */
function leadOf(dialog: HTMLElement, start?: "field" | "title"): "field" | "title" {
  if (start) return start;
  return dialog.dataset.placement === "bottom" && window.matchMedia("(pointer: coarse)").matches ? "title" : "field";
}

function returnFocus(opener: { current: HTMLElement | null }, dialog: HTMLDialogElement | null) {
  const target = opener.current;
  if (!target?.isConnected) return;
  const active = document.activeElement;
  const lost = !active || active === document.body || (dialog !== null && dialog.contains(active));
  if (lost) target.focus({ preventScroll: true });
}
