export const MARK_R = 5.5;

/** The sign on a node or an edge that needs attention, so its colour is not the only one: an exclamation mark, centred on `x`, `y`. */
export function DangerMark({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g className="di-netgraph-alert" transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle r={MARK_R} />
      <path d="M0 -3 V0.5 M0 2.8 V2.9" />
    </g>
  );
}

/** Where it stands on a node with a radius of `r`: on the shape's edge, up to the right. */
export const markOffset = (r: number) => (r + 2) * Math.SQRT1_2;
