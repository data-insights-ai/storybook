import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { onTrackpadPinch } from "../../../internal/trackpadPinch";
import { fitView, zoomAt, type Box, type FitLimits, type View } from "./viewport";

// A press has to travel this far before it pans instead of clicking.
const MOUSE_SLOP = 3;
const TOUCH_SLOP = 8;
// Two fingers closer than this tell no scale yet; the pinch starts once they are this far apart.
const PINCH_FROM = 16;

type Point = { x: number; y: number };

type Gesture =
  | { kind: "press"; at: Point; from: View; touch: boolean }
  | { kind: "pan"; at: Point; from: View }
  | { kind: "pinch"; ids: [number, number]; at: [Point, Point]; from: View };

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/**
 * The view of the drawing and the gestures that move it: a drag pans, two
 * fingers pinch, the wheel with Ctrl or Cmd (a trackpad's pinch) zooms at
 * the pointer. Until the reader moves it, the view fits the layout to the
 * frame, also as the frame resizes; a new set of nodes fits again. A press
 * that `still` accepts (one on a control or a draggable mark) never pans.
 */
export function usePanZoom<E extends HTMLElement | SVGSVGElement = SVGSVGElement>(
  box: Box,
  width: number,
  height: number,
  nodeKey: string,
  { maxFit, minFit, still }: FitLimits & { still?: (target: Element) => boolean } = {},
) {
  const [element, setElement] = useState<E | null>(null);
  const [moved, setMoved] = useState<{ nodeKey: string; view: View } | null>(null);
  const fitted = fitView(box, width, height, { maxFit, minFit });
  const view = moved && moved.nodeKey === nodeKey ? moved.view : fitted;
  const latest = useRef({ view, nodeKey });
  useLayoutEffect(() => {
    latest.current = { view, nodeKey };
  });
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);
  const dragged = useRef(false);

  const show = (next: View) => setMoved({ nodeKey: latest.current.nodeKey, view: next });

  // React listens to the wheel passively; zooming has to keep the page from scrolling along.
  useEffect(() => {
    if (!element) {
      return;
    }
    const zoom = (factor: number, clientX: number, clientY: number) => {
      const frame = element.getBoundingClientRect();
      const next = zoomAt(latest.current.view, factor, clientX - frame.left, clientY - frame.top);
      setMoved({ nodeKey: latest.current.nodeKey, view: next });
    };
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) {
        return;
      }
      event.preventDefault();
      zoom(Math.min(2, Math.max(0.5, Math.exp(-event.deltaY * 0.01))), event.clientX, event.clientY);
    };
    const target: Element & GlobalEventHandlers = element;
    target.addEventListener("wheel", onWheel, { passive: false });
    const stop = onTrackpadPinch(element, () => pointers.current.size > 0, zoom);
    return () => {
      target.removeEventListener("wheel", onWheel);
      stop();
    };
  }, [element]);

  const pointOf = (event: PointerEvent<E>): Point => {
    const frame = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - frame.left, y: event.clientY - frame.top };
  };

  const onPointerDown = (event: PointerEvent<E>) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    if (still && event.target instanceof Element && still(event.target)) {
      return;
    }
    dragged.current = false;
    pointers.current.set(event.pointerId, pointOf(event));
    const from = latest.current.view;
    if (pointers.current.size === 2) {
      const [[a, pa], [b, pb]] = [...pointers.current];
      event.currentTarget.setPointerCapture(event.pointerId);
      // iOS sends a click after a pinch; it selects nothing.
      dragged.current = true;
      gesture.current = { kind: "pinch", ids: [a, b], at: [pa, pb], from };
    } else if (pointers.current.size === 1) {
      gesture.current = { kind: "press", at: pointOf(event), from, touch: event.pointerType !== "mouse" };
    }
  };

  const end = (event: PointerEvent<E>) => {
    pointers.current.delete(event.pointerId);
    gesture.current = null;
  };

  const onPointerMove = (event: PointerEvent<E>) => {
    if (!pointers.current.has(event.pointerId)) {
      return;
    }
    // A mouse released outside the frame before the pan captured it comes back with no button held.
    if (event.pointerType === "mouse" && event.buttons === 0) {
      end(event);
      return;
    }
    const point = pointOf(event);
    pointers.current.set(event.pointerId, point);
    const g = gesture.current;
    if (g?.kind === "press" && distance(point, g.at) > (g.touch ? TOUCH_SLOP : MOUSE_SLOP)) {
      event.currentTarget.setPointerCapture(event.pointerId);
      gesture.current = { kind: "pan", at: g.at, from: g.from };
      dragged.current = true;
    }
    const now = gesture.current;
    if (now?.kind === "pan") {
      show({ k: now.from.k, x: now.from.x + point.x - now.at.x, y: now.from.y + point.y - now.at.y });
    } else if (now?.kind === "pinch") {
      const a = pointers.current.get(now.ids[0]);
      const b = pointers.current.get(now.ids[1]);
      if (!a || !b) {
        return;
      }
      const before = distance(now.at[0], now.at[1]);
      if (before < PINCH_FROM) {
        gesture.current = { ...now, at: [a, b] };
        return;
      }
      // The point between the fingers stays under them, wherever they go.
      const start = middle(now.at[0], now.at[1]);
      const centre = middle(a, b);
      const zoomed = zoomAt(now.from, distance(a, b) / before, start.x, start.y);
      show({ k: zoomed.k, x: zoomed.x + centre.x - start.x, y: zoomed.y + centre.y - start.y });
    }
  };

  return {
    ref: setElement,
    view,
    /** The view that fits the layout to the frame, wherever the reader is now. */
    fitted,
    show,
    fit: () => setMoved(null),
    /** Whether the press that ends in this click moved the view; a click without a press (a screen reader's) never did. */
    wasDrag: (click: MouseEvent) => dragged.current && click.detail > 0,
    handlers: { onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end },
  };
}
