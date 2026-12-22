import { useId, useLayoutEffect, useState, type RefObject } from "react";
import { fixedOrigin, placePlane, planeBounds, planeGap, type PlaneDirection } from "./placePlane";

/** CSS anchor positioning: the plane follows its trigger without a script while the page scrolls. */
const anchorable = () => typeof CSS !== "undefined" && CSS.supports("position-area: bottom");

/**
 * Opens `plane` in the top layer (a manual popover) beside `trigger`, so no
 * ancestor that clips, transforms or stacks (a scroll frame, a virtual row,
 * a table's frame, a collapsed sidebar) cuts it off or covers it, while it
 * stays in the trigger's subtree for focus, outside presses and the theme.
 *
 * Where the browser anchors (CSS anchor positioning) the plane is tied to
 * the trigger by an anchor name and follows it on its own; elsewhere it is
 * placed by script, and without popovers it is fixed in the box its
 * ancestors give it. Either way a script chooses the side with room, below
 * or above (beside, for `beside`), and limits the plane to the room there,
 * on opening, when the window or the visible viewport (an on-screen
 * keyboard) changes or moves, when the page scrolls and when the plane's own size
 * changes, as a submenu or a new item changes it. Returns the side chosen.
 */
export function usePlane({
  open,
  trigger,
  plane,
  anchor,
  container,
  align,
  beside,
}: {
  open: boolean;
  trigger: HTMLElement | null;
  /** The element the plane stands against instead of the trigger: the host control a trigger sits in. */
  anchor?: RefObject<HTMLElement | null>;
  plane: HTMLElement | null;
  /** The element the plane is rendered in, for the origin of a fixed plane without popovers. */
  container: HTMLElement | null;
  align: "start" | "end";
  beside: boolean;
}): PlaneDirection {
  const name = `--di-plane-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  const [direction, setDirection] = useState<PlaneDirection>(beside ? "right" : "down");

  useLayoutEffect(() => {
    const against = anchor?.current ?? trigger;
    if (!open || !against || !plane) return;
    const topLayer = typeof plane.showPopover === "function";
    if (topLayer && !plane.matches(":popover-open")) plane.showPopover();
    const anchored = topLayer && anchorable();
    if (anchored) {
      against.style.setProperty("anchor-name", name);
      plane.style.setProperty("position-anchor", name);
      plane.setAttribute("data-plane-anchored", "");
    }
    let frame = 0;
    const measure = () => {
      const viewport = {
        width: document.documentElement.clientWidth,
        height: window.visualViewport?.height ?? window.innerHeight,
        top: window.visualViewport?.offsetTop ?? 0,
      };
      const bounds = planeBounds(beside ? null : against, viewport.width);
      plane.style.setProperty("--di-plane-room", `${bounds.right - bounds.left}px`);
      // The whole height, also while it is limited and scrolls: what it would take.
      const height = plane.scrollHeight + plane.offsetHeight - plane.clientHeight;
      const at = against.getBoundingClientRect();
      const place = placePlane(at, { width: plane.offsetWidth, height }, viewport, { align, beside, bounds });
      plane.style.setProperty("--di-plane-max", place.maxHeight === null ? "none" : `${place.maxHeight}px`);
      plane.setAttribute("data-plane-direction", place.direction);
      if (anchored) {
        plane.style.setProperty("--di-plane-gap", `${planeGap}px`);
        plane.style.setProperty("--di-plane-dx", `${place.left - at.left}px`);
      } else {
        const origin = topLayer ? { x: 0, y: 0 } : fixedOrigin(container ?? plane);
        plane.style.setProperty("top", `${place.top - origin.y}px`);
        plane.style.setProperty("left", `${place.left - origin.x}px`);
      }
      setDirection(place.direction);
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    const resized = new ResizeObserver(later);
    resized.observe(plane);
    window.addEventListener("scroll", measure, { capture: true, passive: true });
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("scroll", measure);
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      window.removeEventListener("scroll", measure, { capture: true });
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("scroll", measure);
      if (against.style.getPropertyValue("anchor-name") === name) against.style.removeProperty("anchor-name");
    };
  }, [open, trigger, anchor, plane, container, align, beside, name]);

  return direction;
}
