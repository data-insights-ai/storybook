/** What a layout covers, in layout units. */
export type Box = { left: number; top: number; right: number; bottom: number };

/** How the layout is shown: a point at layout (lx, ly) is drawn at (lx · k + x, ly · k + y). */
export type View = { k: number; x: number; y: number };

export const MIN_ZOOM = 0.15;
export const MAX_ZOOM = 4;
/** One press of a zoom button. */
export const ZOOM_STEP = 1.5;
/** A small graph is spread, never blown up past this; shapes and labels keep their size at any zoom above 1. */
export const MAX_FIT = 2;

/** Room kept round the fitted layout: the labels hang below, above and beside a node. */
const MARGIN_X = 72;
/** A narrow frame keeps a share of its width instead, so a phone draws the layout as large as it can. */
const MARGIN_X_SHARE = 0.08;
const MARGIN_TOP = 44;
const MARGIN_BOTTOM = 44;

const clampZoom = (k: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, k));

/** How far a fitted view may spread or shrink the layout. */
export type FitLimits = {
  /** The most a small layout is spread: twice its size by default. */
  maxFit?: number;
  /** The least a large layout is shrunk to; one still too tall then shows its top, and the reader pans down. */
  minFit?: number;
};

/** The room a fitted layout has in a frame of the given size. */
export const fitRoom = (width: number, height: number) => ({
  x: Math.max(1, width - 2 * Math.min(MARGIN_X, width * MARGIN_X_SHARE)),
  y: Math.max(1, height - MARGIN_TOP - MARGIN_BOTTOM),
});

/** The view that shows the whole layout in a frame of the given size, within the limits. */
export function fitView(
  box: Box,
  width: number,
  height: number,
  { maxFit = MAX_FIT, minFit = MIN_ZOOM }: FitLimits = {},
): View {
  const { x: roomX, y: roomY } = fitRoom(width, height);
  const spanX = Math.max(1, box.right - box.left);
  const spanY = Math.max(1, box.bottom - box.top);
  const k = clampZoom(Math.max(minFit, Math.min(maxFit, roomX / spanX, roomY / spanY)));
  return {
    k,
    x: width / 2 - ((box.left + box.right) / 2) * k,
    y: spanY * k > roomY ? MARGIN_TOP - box.top * k : MARGIN_TOP + roomY / 2 - ((box.top + box.bottom) / 2) * k,
  };
}

/** The view zoomed by a factor, keeping the drawn point (px, py) where it is. */
export function zoomAt(view: View, factor: number, px: number, py: number): View {
  const k = clampZoom(view.k * factor);
  const applied = k / view.k;
  return { k, x: px - (px - view.x) * applied, y: py - (py - view.y) * applied };
}

/** The view moved so the layout point (lx, ly) is drawn at the frame's centre. */
export function centreOn(view: View, lx: number, ly: number, width: number, height: number): View {
  return { k: view.k, x: width / 2 - lx * view.k, y: height / 2 - ly * view.k };
}

export const canZoomIn = (view: View) => view.k < MAX_ZOOM - 1e-6;
export const canZoomOut = (view: View) => view.k > MIN_ZOOM + 1e-6;
