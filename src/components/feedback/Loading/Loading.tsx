import type { ReactNode } from "react";
import { cx } from "../../../internal/cx";
import { useDelayed } from "../../../internal/useDelayed";
import { LoadingPage } from "./shapes/LoadingPage";
import { LoadingRows } from "./shapes/LoadingRows";
import { LoadingTable } from "./shapes/LoadingTable";
import "../Delayed/Delayed.css";
import "./Loading.css";

export type LoadingShape = "inline" | "app" | "list" | "detail" | "form" | "table" | "rows";

/**
 * Something is on its way and there is no count to give. One status
 * region in the shape of the wait: a turning ring with its word
 * (`inline`), the mark while the application starts (`app`), the page or
 * table it will become (`list`, `detail`, `form`, `table`), or the rows
 * alone of a list whose title and search already stand (`rows`), with bars
 * standing in for the values.
 *
 * A table that loads keeps its `FilterBar`, given as the child: the same search and filters
 * stand in the frame's head from the first frame, so nothing moves when
 * the rows arrive.
 *
 * `inset="surface"` sets an `inline` wait in by the inset of the surface it
 * stands in, so in a pane that runs its content to the edges it starts where
 * the pane's content does; a pane the product draws itself sets that inset
 * as `--di-pane-inset`.
 *
 * Nothing appears for the first `delay` ms, and the space is reserved
 * from the first frame, so a fast answer neither flashes nor shifts the
 * page. Only the bars and the dots breathe; nothing sweeps, and
 * `prefers-reduced-motion` holds everything still.
 */
export function Loading({
  label,
  shape = "inline",
  rows,
  heading = true,
  index = false,
  delay = 150,
  inset = "none",
  className,
  children,
}: {
  /** What is being waited for, as a short sentence: "Loading sources". Shown for `inline` and `app`, read out for the others. */
  label: string;
  shape?: LoadingShape;
  /** How many rows `list`, `table` and `rows` draw. */
  rows?: number;
  /** `list`, `detail` and `form`: false when the layout around already shows the page header. */
  heading?: boolean;
  /** `list` and `table`: the table has a `TableIndex` column, so the skeleton keeps its place. */
  index?: boolean;
  /** Milliseconds before anything appears; 0 shows it at once. */
  delay?: number;
  /** `inline`: `surface` sets it in by the pane's inset (`--di-pane-inset` where the product sets it, else the surface's), in line with the pane's content. */
  inset?: "none" | "surface";
  className?: string;
  /** `table`: the `FilterBar` the loaded `DataTable` holds, drawn in the frame's head while the rows load. */
  children?: ReactNode;
}) {
  const shown = useDelayed(delay);
  const visible = shape === "inline" || shape === "app";
  if (shape === "table") {
    return (
      <LoadingTable rows={rows ?? 5} index={index} status={{ label, shown }} className={className}>
        {children}
      </LoadingTable>
    );
  }
  return (
    <div
      className={cx(
        "di-loading",
        visible && `di-loading-${shape}`,
        shape === "inline" && inset === "surface" && "is-inset",
        "di-delayed",
        className,
      )}
      data-shown={shown}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      {shape === "inline" ? <span className="di-loading-ring" aria-hidden /> : null}
      {shape === "app" ? <AppMark /> : null}
      <span className={visible ? "di-loading-label" : "di-sr"}>{label}</span>
      {shape === "rows" ? <LoadingRows rows={rows ?? 5} /> : null}
      {shape === "list" || shape === "detail" || shape === "form" ? (
        <LoadingPage shape={shape} rows={rows ?? 6} heading={heading} index={index} />
      ) : null}
    </div>
  );
}

/** The mark drawn inline, so it takes the theme: navy on paper, ivory after dark. */
function AppMark() {
  return (
    <svg className="di-loading-mark" viewBox="0 0 145 132.2" aria-hidden focusable="false">
      <g className="di-loading-strokes">
        <polyline points="58.2 3.2 3.7 34.7 3.7 97.5 58.2 129" />
        <polyline points="86.8 129 141.3 97.5 141.3 34.7 86.8 3.2" />
        <line x1="108.1" y1="40.6" x2="108.1" y2="87.5" />
        <polyline points="23.2 89.2 51.6 36.1 79.5 89.2" />
      </g>
      <circle className="di-loading-dot" cx="23.2" cy="92.2" r="7.9" />
      <circle className="di-loading-dot" cx="80.1" cy="92.2" r="7.9" />
      <circle className="di-loading-dot" cx="108.1" cy="92.2" r="7.9" />
      <circle className="di-loading-seal" cx="108.1" cy="33.9" r="7.9" />
    </svg>
  );
}
