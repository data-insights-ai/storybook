import { foldStep } from "./labels/boxes";
import type { NetworkGraphNodeKind } from "../layout/graph";

/** The drawn shape of a node of a kind, centred on the origin, with a radius of `r`. */
export function NodeShape({ kind, r }: { kind: NetworkGraphNodeKind; r: number }) {
  if (kind === "gateway") {
    const half = r / Math.SQRT2;
    return (
      <rect
        className="di-netgraph-shape"
        x={-half}
        y={-half}
        width={2 * half}
        height={2 * half}
        rx={Math.min(4, half / 3)}
        transform="rotate(45)"
      />
    );
  }
  if (kind === "folded") {
    const step = foldStep(r);
    return (
      <>
        <circle className="di-netgraph-shape is-behind" cx={2 * step} cy={-2 * step} r={r} />
        <circle className="di-netgraph-shape is-behind" cx={step} cy={-step} r={r} />
        <circle className="di-netgraph-shape" r={r} />
      </>
    );
  }
  return <circle className="di-netgraph-shape" r={r} />;
}
