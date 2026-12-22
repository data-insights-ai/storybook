/** Safari's own event for a pinch; no other browser has it, and TypeScript does not know it. */
type SafariGesture = UIEvent & { scale: number; clientX: number; clientY: number };

/**
 * A pinch on a trackpad in Safari, which sends gesture events where other browsers send a wheel with Ctrl. `zoom` gets
 * how much closer each step looks (over 1 is closer), the point it happens at, and whether it is the pinch's first.
 * Fingers on a screen send these events as well: while `touched` they are left to the pointer events.
 */
export function onTrackpadPinch(
  element: Element,
  touched: () => boolean,
  zoom: (closer: number, clientX: number, clientY: number, first: boolean) => void,
): () => void {
  let scale = 1;
  let first = true;
  const start = (event: Event) => {
    if (touched()) return;
    event.preventDefault();
    scale = 1;
    first = true;
  };
  const change = (event: Event) => {
    if (touched()) return;
    event.preventDefault();
    const gesture = event as SafariGesture;
    if (!(gesture.scale > 0) || gesture.scale === scale) return;
    zoom(gesture.scale / scale, gesture.clientX, gesture.clientY, first);
    scale = gesture.scale;
    first = false;
  };
  element.addEventListener("gesturestart", start, { passive: false });
  element.addEventListener("gesturechange", change, { passive: false });
  return () => {
    element.removeEventListener("gesturestart", start);
    element.removeEventListener("gesturechange", change);
  };
}
