import type { CSSProperties } from "react";
import "./LoadingRows.css";

const titles = [264, 212, 236, 188, 248];
const lines = [196, 284, 224, 252, 176];

/** The rows of a list of records and nothing round them: a title over a line, a value at the end. */
export function LoadingRows({ rows }: { rows: number }) {
  return (
    <div className="di-loading-rows" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="di-loading-row" style={{ "--di-skeleton-row": i } as CSSProperties}>
          <div className="di-loading-row-name">
            <span className="di-loading-bar is-row-title" style={{ width: titles[i % titles.length] }} />
            <span className="di-loading-bar is-row-line" style={{ width: lines[i % lines.length] }} />
          </div>
          <span className="di-loading-bar is-value" />
        </div>
      ))}
    </div>
  );
}
