import { useEffect, useState } from "react";

/** The attribute a product puts on a bar of its own at the bottom of the window, so receipts stand above it. */
const toastsAboveAttribute = "data-toasts-above";

/** How far the top of the highest marked bar stands above the window's bottom edge, in px. */
function lift(): number {
  let most = 0;
  for (const bar of document.querySelectorAll(`[${toastsAboveAttribute}]`)) {
    const box = bar.getBoundingClientRect();
    if (box.height > 0) most = Math.max(most, window.innerHeight - box.top);
  }
  return Math.max(0, Math.round(most));
}

/**
 * While `active` (a receipt is shown at the bottom), measures the bars marked
 * `data-toasts-above` and follows their size, the window's and the on-screen
 * keyboard's, so the receipt stands above them without the product measuring.
 */
export function useToastLift(active: boolean): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (!active) return;
    const measure = () => setHeight(lift());
    measure();
    const sized = new ResizeObserver(measure);
    for (const bar of document.querySelectorAll(`[${toastsAboveAttribute}]`)) sized.observe(bar);
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    return () => {
      sized.disconnect();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [active]);
  return active ? height : 0;
}
