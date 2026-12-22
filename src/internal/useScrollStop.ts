import { useLayoutEffect, useState, type RefObject } from "react";

const stops =
  'a[href], button:not(:disabled), input:not(:disabled, [type="hidden"]), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])';

/**
 * Whether a region that scrolls needs a tab stop of its own: it holds more
 * than it shows and nothing in it takes the focus, so without one the
 * keyboard could not scroll it (WCAG 2.1.1). Followed as its size and its
 * content change; `mount` is what the caller renders the region anew for.
 */
export function useScrollStop(ref: RefObject<HTMLElement | null>, mount: unknown): boolean {
  const [stop, setStop] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () =>
      setStop(
        el.scrollHeight > el.clientHeight + 1 &&
          !Array.from(el.querySelectorAll<HTMLElement>(stops)).some((node) => node.getClientRects().length > 0),
      );
    measure();
    const sizes = new ResizeObserver(measure);
    const observe = () => [el, ...el.children].forEach((node) => sizes.observe(node));
    observe();
    const content = new MutationObserver(() => {
      observe();
      measure();
    });
    content.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled", "hidden"] });
    return () => {
      sizes.disconnect();
      content.disconnect();
    };
  }, [ref, mount]);
  return stop;
}
