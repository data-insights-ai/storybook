import { useMemo, useSyncExternalStore } from "react";

function read(key: string): boolean | undefined {
  try {
    const stored = window.localStorage.getItem(key);
    return stored === "expanded" ? true : stored === "collapsed" ? false : undefined;
  } catch {
    return undefined;
  }
}

const never = () => () => {};

/** The choice kept under `key`, read once per key; undefined without one, and while a page from the server hydrates. */
export function useStoredExpanded(key: string | undefined): boolean | undefined {
  const inBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return useMemo(() => (key && inBrowser ? read(key) : undefined), [key, inBrowser]);
}

/** Keeps a choice the person made, never a default. */
export function storeExpanded(key: string | undefined, expanded: boolean) {
  if (!key) return;
  try {
    window.localStorage.setItem(key, expanded ? "expanded" : "collapsed");
  } catch {
    // Private mode or blocked storage: the sidebar still works, it just forgets.
  }
}
