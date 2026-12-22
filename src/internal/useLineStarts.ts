import { useLayoutEffect, type RefObject } from "react";

/**
 * Marks every child of the box that begins a visual line with
 * `data-line-start`, so the separator drawn before it can be left out: a
 * wrapped line of facts never starts with "·". Measured again whenever the
 * box changes size or a font finishes loading, always with every separator in
 * place: a child that fits only without its own would otherwise lose and
 * regain it without end.
 */
export function useLineStarts(ref: RefObject<HTMLElement | null>, content: unknown) {
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const mark = () => {
      const children = Array.from(box.children);
      for (const child of children) child.removeAttribute("data-line-start");
      let above = -Infinity;
      const starts = children.filter((child) => {
        const { top, bottom, width } = child.getBoundingClientRect();
        if (width === 0) return false;
        const start = top >= above - 2;
        above = bottom;
        return start;
      });
      for (const child of starts) child.setAttribute("data-line-start", "");
    };
    mark();
    // Each item too: an item can change width while the line keeps its height.
    const observer = new ResizeObserver(mark);
    observer.observe(box);
    for (const child of Array.from(box.children)) observer.observe(child);
    const fonts = box.ownerDocument.fonts;
    fonts?.addEventListener("loadingdone", mark);
    return () => {
      observer.disconnect();
      fonts?.removeEventListener("loadingdone", mark);
    };
  }, [ref, content]);
}
