/*
 * Chromium reports "ResizeObserver loop completed with undelivered notifications" when an observer's callback changes
 * the size of something observed, and delivers the rest in the next frame: nothing is lost. A virtualised table does
 * that by design (its rows are measured as they render and the spacers follow), so the report is noise in every
 * run. Only this exact message is dropped; any other error still reaches the test.
 */
const LOOP = "ResizeObserver loop completed with undelivered notifications.";

window.addEventListener(
  "error",
  (event) => {
    if (event.message !== LOOP) return;
    event.stopImmediatePropagation();
    event.preventDefault();
  },
  { capture: true },
);
