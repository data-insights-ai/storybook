/** Where a detached plane (a menu, a submenu, a flyout) opens relative to its trigger. */
export type PlaneDirection = "down" | "up" | "right" | "right-up";

export type PlaneSpan = { left: number; right: number };

export type PlanePlace = {
  top: number;
  left: number;
  direction: PlaneDirection;
  /** The height the plane is limited to, scrolling inside, or null when it fits whole. */
  maxHeight: number | null;
};

export const planeGap = 4;
export const planeMargin = 8;

/**
 * The viewport position of a plane of this size beside the trigger: below
 * it, or beside it (a collapsed sidebar's rail, a submenu); above it, or
 * upwards beside it, when it fits there and not below. A plane that fits
 * neither way opens where there is more room and is limited to that room,
 * so its last item can still be reached. Kept inside `bounds` across, the
 * viewport or the frame it opens from. `viewport.top` is where the part the
 * reader sees starts, which iOS moves down under an on-screen keyboard.
 */
export function placePlane(
  at: { top: number; bottom: number; left: number; right: number },
  size: { width: number; height: number },
  viewport: { width: number; height: number; top?: number },
  options: { align: "start" | "end"; beside: boolean; bounds: PlaneSpan },
): PlanePlace {
  const screen = { left: planeMargin, right: viewport.width - planeMargin };
  const first = (viewport.top ?? 0) + planeMargin;
  const last = (viewport.top ?? 0) + viewport.height - planeMargin;
  if (options.beside) {
    // Beside: from the trigger's top down, or from its bottom up.
    const below = last - at.top;
    const above = at.bottom - first;
    const up = size.height > below && (size.height <= above || above > below);
    const room = up ? above : below;
    const height = Math.min(size.height, room);
    const after = at.right + planeGap;
    // A submenu that has no room after its item opens before it.
    const left =
      after + size.width > screen.right && at.left - planeGap - size.width >= screen.left
        ? at.left - planeGap - size.width
        : across(after, size.width, options.bounds, screen);
    return {
      top: up ? at.bottom - height : at.top,
      left,
      direction: up ? "right-up" : "right",
      maxHeight: size.height > room ? room : null,
    };
  }
  const below = last - at.bottom - planeGap;
  const above = at.top - planeGap - first;
  const up = size.height > below && (size.height <= above || above > below);
  const room = up ? above : below;
  const height = Math.min(size.height, room);
  return {
    top: up ? at.top - planeGap - height : at.bottom + planeGap,
    left: across(options.align === "start" ? at.left : at.right - size.width, size.width, options.bounds, screen),
    direction: up ? "up" : "down",
    maxHeight: size.height > room ? room : null,
  };
}

function across(left: number, width: number, bounds: PlaneSpan, screen: PlaneSpan) {
  return clampX(clampX(left, width, bounds), width, screen);
}

function clampX(left: number, width: number, bounds: PlaneSpan) {
  return Math.max(bounds.left, Math.min(left, bounds.right - width));
}

/**
 * The span across that a plane opening from `trigger` keeps to: its nearest
 * ancestor that clips overflow (a sidebar, a rail, a table's frame), so a menu
 * there is no wider than it was when the frame held it, or, without a trigger
 * to keep to, the viewport.
 */
export function planeBounds(trigger: Element | null, viewportWidth: number): PlaneSpan {
  for (let node = trigger?.parentElement; node && node !== document.body; node = node.parentElement) {
    if (getComputedStyle(node).overflowX !== "visible") {
      const frame = node.getBoundingClientRect();
      return {
        left: Math.max(planeMargin, frame.left + planeGap),
        right: Math.min(viewportWidth - planeMargin, frame.right - planeGap),
      };
    }
  }
  return { left: planeMargin, right: viewportWidth - planeMargin };
}

/**
 * The viewport origin of the box a fixed plane inside `anchor` is placed in:
 * the viewport, or an ancestor that transforms, filters or contains its
 * layout (a container query's container does).
 */
export function fixedOrigin(anchor: HTMLElement): { x: number; y: number } {
  const probe = document.createElement("div");
  probe.style.position = "fixed";
  probe.style.inset = "0 auto auto 0";
  probe.style.width = "0";
  probe.style.height = "0";
  anchor.append(probe);
  const at = probe.getBoundingClientRect();
  probe.remove();
  return { x: at.left, y: at.top };
}
