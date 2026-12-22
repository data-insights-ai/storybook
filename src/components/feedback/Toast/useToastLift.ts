import { useEffect, useState } from "react";

/** The attribute a product puts on a bar of its own at the bottom of the window, so receipts stand above it. */
const marked = "[data-toasts-above]";
/** A dialog's footer this close to the window's bottom edge is a bar there; one of a dialog in the middle is not. */
const atBottom = 96;

/** The bars a receipt stands above: the marked ones, or in a modal `dialog` its own marked ones and its footer. */
const barsOf = (dialog?: HTMLElement) =>
  dialog ? dialog.querySelectorAll(`${marked}, .di-dialog-footer`) : document.querySelectorAll(marked);

/** How far the top of the highest bar stands above the window's bottom edge, in px. */
function lift(dialog?: HTMLElement): number {
  let most = 0;
  for (const bar of barsOf(dialog)) {
    const box = bar.getBoundingClientRect();
    if (box.height > 0 && (!dialog || window.innerHeight - box.bottom < atBottom))
      most = Math.max(most, window.innerHeight - box.top);
  }
  return Math.max(0, Math.round(most));
}

/**
 * While `active` (a receipt is shown at the bottom), measures the bars marked
 * `data-toasts-above` and follows their size, the window's and the on-screen
 * keyboard's, so the receipt stands above them without the product measuring.
 * Over an open modal `dialog` it follows that dialog's footer instead.
 */
export function useToastLift(active: boolean, dialog?: HTMLElement): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (!active) return;
    const measure = () => setHeight(lift(dialog));
    measure();
    const sized = new ResizeObserver(measure);
    for (const bar of barsOf(dialog)) sized.observe(bar);
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    return () => {
      sized.disconnect();
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [active, dialog]);
  return active ? height : 0;
}
