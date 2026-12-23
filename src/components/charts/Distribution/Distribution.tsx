import { cx } from "../../../internal/cx";
import { LevelMeter } from "../../status/LevelMeter";
import { TextLink } from "../../text/TextLink";
import "./Distribution.css";

/**
 * A ranked breakdown: each row states its own value, and its `LevelMeter`
 * bar is the second channel rather than the only one. Each bar is a meter
 * on 0 to 100 %, so a screen reader hears the share as well as the count,
 * rounded to a whole percent; a share of nothing (0 of 0) is 0.
 *
 * A row's `tone` puts its bar on the status ramp, for a breakdown whose rows
 * are themselves states: open work by priority, findings by severity. The
 * label still names the state, so the colour is never the only channel. A
 * row with an `href` links its label to what it counts.
 */
export function Distribution({
  rows,
  totalLabel,
  totalValue,
  className,
}: {
  rows: {
    label: string;
    value: string;
    percent: number;
    tone?: "neutral" | "warn" | "danger";
    /** Where the row's parts are listed: the label becomes a plain link. */
    href?: string;
  }[];
  /** Names the total; leave both out where the page states it already. */
  totalLabel?: string;
  totalValue?: string;
  className?: string;
}) {
  return (
    <div className={cx("di-distribution", className)}>
      {rows.map((row, at) => {
        const percent = Number.isFinite(row.percent) ? Math.round(row.percent) : 0;
        return (
          <div key={`${row.label}-${at}`} className="di-distribution-row">
            <div className="di-distribution-head">
              <span className="di-distribution-label">
                {row.href ? (
                  <TextLink plain href={row.href}>
                    {row.label}
                  </TextLink>
                ) : (
                  row.label
                )}
              </span>
              <span className="di-distribution-value">{row.value}</span>
            </div>
            <LevelMeter
              className="di-distribution-meter"
              label={row.label}
              value={percent}
              valueText={`${row.value}, ${percent}%`}
              segments="continuous"
              tone={row.tone ?? "neutral"}
            />
          </div>
        );
      })}
      {totalLabel && totalValue ? (
        <div className="di-distribution-total">
          <span className="di-distribution-total-label">{totalLabel}</span>
          <span className="di-distribution-total-value">{totalValue}</span>
        </div>
      ) : null}
    </div>
  );
}
