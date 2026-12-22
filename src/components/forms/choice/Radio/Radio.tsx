import { cx } from "../../../../internal/cx";
import { ChoiceText, type ChoiceProps } from "../Choice";

/** A native radio. Group them with a shared `name` inside a `ChoiceGroup`. */
export function Radio({ id, label, description = "", className, disabled = false, title, ...props }: ChoiceProps) {
  return (
    <div className={cx("di-choice", className)} title={title}>
      <span className="di-choice-control">
        <span className="di-choice-mark">
          <input
            id={id}
            type="radio"
            className="di-choice-input"
            disabled={disabled}
            title={title}
            aria-describedby={description === "" ? undefined : `${id}-desc`}
            {...props}
          />
          <span className="di-choice-dot" aria-hidden />
        </span>
      </span>
      <ChoiceText id={id} label={label} description={description} />
    </div>
  );
}
