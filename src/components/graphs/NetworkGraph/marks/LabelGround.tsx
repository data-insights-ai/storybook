import type { Box } from "../../view";

/** The ground a label stands on. */
export function LabelGround({ box }: { box: Box }) {
  return (
    <rect
      className="di-netgraph-label-ground"
      x={box.left}
      y={box.top}
      width={box.right - box.left}
      height={box.bottom - box.top}
    />
  );
}
