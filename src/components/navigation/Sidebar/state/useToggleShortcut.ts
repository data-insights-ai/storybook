import { useEffect } from "react";
import { blockedByDialog, editable } from "../../../../internal/useShortcut";

/** Cmd or Ctrl with `key`, also under caps lock; with Shift it is the browser's (its bookmarks bar). Not behind a modal dialog. */
export function useToggleShortcut(key: string | false, toggle: () => void) {
  useEffect(() => {
    if (key === false) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      if (event.repeat || event.defaultPrevented) return;
      // Cmd/Ctrl+B means bold inside a text field; leave it to the field.
      if (event.key.toLowerCase() !== key.toLowerCase() || editable(event.target) || blockedByDialog()) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [key, toggle]);
}
