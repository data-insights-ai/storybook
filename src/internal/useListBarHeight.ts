import { useLayoutEffect, type RefObject } from "react";

/**
 * A sticky row above a list (the filter bar, the selection bar in its place)
 * hands its height to its parent as `--di-list-toolbar-h`, so the list's own
 * sticky head and the page's side column stop under it.
 */
export function useListBarHeight(ref: RefObject<HTMLElement | null>, on: boolean) {
  useLayoutEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent || !on) return;
    const set = () => parent.style.setProperty("--di-list-toolbar-h", `${el.offsetHeight}px`);
    set();
    const observer = new ResizeObserver(set);
    observer.observe(el);
    return () => {
      observer.disconnect();
      parent.style.removeProperty("--di-list-toolbar-h");
    };
  }, [ref, on]);
}
