import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { onTrackpadPinch } from "../../../../internal/trackpadPinch";
import { brokenScaleOf, dragTo, stretchTo, zoomAt, zoomMiddle, type Plot, type Span } from "../../scale";

// A finger has to travel this far, and more sideways than down, before it pans instead of scrolling.
const TOUCH_SLOP = 8;
const MOUSE_SLOP = 3;
// Wheel events closer together than this are one gesture, and one step back.
const GESTURE_GAP = 400;

type Gesture =
  | { kind: "press"; x: number; y: number; touch: boolean }
  | { kind: "brush"; from: number }
  | { kind: "pan"; last: number }
  | { kind: "pinch"; ids: [number, number]; times: [number, number] };

export type ViewChange = (next: Span, record: boolean) => void;

type Options = {
  view: Span;
  plot: Plot;
  onView: ViewChange;
  /** A press on the plot; whether it found something there. */
  onPick: (px: number, py: number) => boolean;
};

export function useGestures<T extends HTMLElement>(options: Options) {
  // A callback ref, so the wheel listener follows the element when it mounts after the first measurement.
  const [element, setElement] = useState<T | null>(null);
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [brush, setBrush] = useState<{ from: number; to: number } | null>(null);
  const pointers = useRef(new Map<number, number>());
  const gesture = useRef<Gesture | null>(null);
  const lastWheel = useRef(0);
  // What the last two presses found, which are the two of a double click.
  const found = useRef([false, false]);

  const xOf = (clientX: number) => clientX - (element?.getBoundingClientRect().left ?? 0);
  const yOf = (clientY: number) => clientY - (element?.getBoundingClientRect().top ?? 0);

  // React listens to wheel passively; zooming has to keep the page from scrolling along.
  useEffect(() => {
    if (!element) {
      return;
    }
    const left = () => element.getBoundingClientRect().left;
    const onWheel = (event: WheelEvent) => {
      const { view, plot, onView } = latest.current;
      const zoom = event.ctrlKey || event.metaKey;
      // macOS turns a wheel held with Shift sideways itself.
      const sideways = event.shiftKey
        ? event.deltaY || event.deltaX
        : Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : 0;
      if (!zoom && !sideways) {
        return;
      }
      event.preventDefault();
      const record = event.timeStamp - lastWheel.current > GESTURE_GAP;
      lastWheel.current = event.timeStamp;
      if (zoom) {
        const factor = Math.min(2, Math.max(0.5, Math.exp(event.deltaY * 0.01)));
        onView(zoomAt(view, event.clientX - left(), factor, plot), record);
      } else {
        onView(dragTo(view, plot.px / 2, plot.px / 2 - sideways, plot), record);
      }
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    const stop = onTrackpadPinch(
      element,
      () => pointers.current.size > 0,
      (closer, clientX, _, first) => {
        const { view, plot, onView } = latest.current;
        onView(zoomAt(view, clientX - left(), 1 / closer, plot), first);
      },
    );
    return () => {
      element.removeEventListener("wheel", onWheel);
      stop();
    };
  }, [element]);

  const onPointerDown = (event: PointerEvent<T>) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const x = xOf(event.clientX);
    pointers.current.set(event.pointerId, x);
    if (pointers.current.size === 2) {
      // Left finger first.
      const [[a, xa], [b, xb]] = [...pointers.current].sort((p, q) => p[1] - q[1]);
      const { view, plot } = latest.current;
      const scale = brokenScaleOf(view, plot.px, plot.gaps);
      gesture.current = { kind: "pinch", ids: [a, b], times: [scale.at(xa), scale.at(xb)] };
      latest.current.onView(view, true);
      setBrush(null);
    } else if (pointers.current.size === 1) {
      gesture.current = {
        kind: "press",
        x,
        y: event.clientY,
        touch: event.pointerType !== "mouse",
      };
    }
  };

  const onPointerMove = (event: PointerEvent<T>) => {
    const x = xOf(event.clientX);
    if (event.pointerType === "mouse") {
      setHover({ x, y: yOf(event.clientY) });
    }
    if (!pointers.current.has(event.pointerId)) {
      return;
    }
    pointers.current.set(event.pointerId, x);
    const { view, plot, onView } = latest.current;
    const g = gesture.current;
    if (g?.kind === "press") {
      const dx = Math.abs(x - g.x);
      if (g.touch && dx > TOUCH_SLOP && dx > Math.abs(event.clientY - g.y)) {
        gesture.current = { kind: "pan", last: x };
        onView(view, true);
      } else if (!g.touch && dx > MOUSE_SLOP) {
        const from = Math.min(plot.px, g.x);
        gesture.current = { kind: "brush", from };
        setBrush({ from, to: Math.min(plot.px, x) });
      }
    } else if (g?.kind === "brush") {
      setBrush({ from: g.from, to: Math.min(plot.px, Math.max(0, x)) });
    } else if (g?.kind === "pan") {
      onView(dragTo(view, g.last, x, plot), false);
      gesture.current = { kind: "pan", last: x };
    } else if (g?.kind === "pinch") {
      // The two instants under the fingers stay under them, wherever the fingers go.
      const xa = pointers.current.get(g.ids[0]);
      const xb = pointers.current.get(g.ids[1]);
      if (xa === undefined || xb === undefined || xb - xa < 16) {
        return;
      }
      onView(stretchTo(view, g.times, [xa, xb], plot), false);
    }
  };

  const end = (event: PointerEvent<T>, cancelled: boolean) => {
    pointers.current.delete(event.pointerId);
    const g = gesture.current;
    if (pointers.current.size > 0 && g?.kind === "pinch") {
      gesture.current = null;
      return;
    }
    gesture.current = null;
    setBrush(null);
    if (cancelled) {
      return;
    }
    const { view, plot, onView, onPick } = latest.current;
    if (g?.kind === "brush") {
      const to = Math.min(plot.px, Math.max(0, xOf(event.clientX)));
      const [lo, hi] = [Math.min(g.from, to), Math.max(g.from, to)];
      if (hi - lo >= 4) {
        const scale = brokenScaleOf(view, plot.px, plot.gaps);
        onView({ start: scale.at(lo), end: scale.at(hi) }, true);
      }
    } else if (g?.kind === "press") {
      found.current = [found.current[1], onPick(xOf(event.clientX), yOf(event.clientY))];
    }
  };

  const onDoubleClick = (event: { clientX: number }) => {
    // On a bar or an event the two presses have already looked closer or picked it.
    if (found.current.some(Boolean)) return;
    const { view, plot, onView } = latest.current;
    onView(zoomAt(view, xOf(event.clientX), 2, plot), true);
  };

  const onKeyDown = (event: KeyboardEvent<T>) => {
    // Text zoom and the way back through the pages are the browser's.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { view, plot, onView } = latest.current;
    const centre = plot.px / 2;
    const step = plot.px * (event.shiftKey ? 0.5 : 0.1);
    const next: Record<string, () => Span> = {
      ArrowLeft: () => dragTo(view, centre, centre + step, plot),
      ArrowRight: () => dragTo(view, centre, centre - step, plot),
      "+": () => zoomMiddle(view, 0.5, plot),
      "=": () => zoomMiddle(view, 0.5, plot),
      "-": () => zoomMiddle(view, 2, plot),
      "0": () => plot.bounds,
      Home: () => plot.bounds,
    };
    const move = next[event.key];
    if (move) {
      event.preventDefault();
      onView(move(), true);
    }
  };

  return {
    ref: setElement,
    hover,
    brush,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (event: PointerEvent<T>) => end(event, false),
      onPointerCancel: (event: PointerEvent<T>) => end(event, true),
      onPointerLeave: (event: PointerEvent<T>) => event.pointerType === "mouse" && setHover(null),
      onDoubleClick,
      onKeyDown,
    },
  };
}
