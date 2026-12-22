/**
 * Whether an event belongs to a modal dialog opened from `host` (a menu) and
 * not to `host` itself. The dialog stands at the end of the body, so the DOM
 * calls it outside, while React still passes its events up to the host.
 */
export function inDialogOver(target: EventTarget | null, host: Element | null): boolean {
  const dialog = target instanceof Element ? target.closest("dialog") : null;
  return dialog !== null && !dialog.contains(host);
}
