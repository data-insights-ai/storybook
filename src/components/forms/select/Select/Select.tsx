import type { ReactNode, SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cx } from "../../../../internal/cx";
import { FieldHint, type HintTone } from "../../field/FieldHint";
import type { LabelTrack } from "../../field/Field";
import { FieldLabel } from "../../field/FieldLabel";
import { FieldConfidence, type FieldConfidenceReading } from "../../field/FieldConfidence";
import "../../field/Field/Field.css";
import "./Select.css";

/**
 * A native select. The caller maps its own data into `option` children,
 * so the control never owns a list it cannot see. Opened with a pointer
 * where the browser allows it, the list is drawn like a `ComboBox`'s; a
 * phone keeps its own picker.
 *
 * The line under it follows `TextField`: one `hint`, one `hintTone`.
 */
export function Select({
  id,
  label,
  hint = "",
  hintTone = "neutral",
  confidence,
  labelTrack = "record",
  hideLabel = false,
  mono = false,
  className,
  disabled = false,
  required = false,
  children,
  "aria-describedby": described,
  ...props
}: {
  id: string;
  label: string;
  /** The line under the field. Empty means none. */
  hint?: string;
  /** What that line is. `error` also marks the control invalid. */
  hintTone?: HintTone;
  /**
   * A value a model filled in: a meter and the reading in words take the
   * place of the hint. An error hint still replaces them.
   */
  confidence?: FieldConfidenceReading;
  /** Which track the label runs in. `record` is the console, `prose` a form. */
  labelTrack?: LabelTrack;
  /**
   * Keeps the label for assistive technology only, for a control whose
   * column or row already names it, such as a role picker in a table.
   */
  hideLabel?: boolean;
  /** Mono when the options are identifiers a machine wrote; words stay in the UI track. */
  mono?: boolean;
  disabled?: boolean;
  required?: boolean;
  children: ReactNode;
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, "children">) {
  const invalid = hint !== "" && hintTone === "error";
  const reading = invalid ? undefined : confidence;
  const describedBy = cx((hint !== "" || reading) && `${id}-hint`, described) || undefined;

  return (
    <div className={cx("di-field", className)}>
      <FieldLabel htmlFor={id} label={label} labelTrack={labelTrack} hideLabel={hideLabel} required={required} />
      <div className="di-select">
        <select
          id={id}
          className={cx("di-control", "di-select-control", mono && "di-control-mono")}
          disabled={disabled}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="di-select-caret" aria-hidden />
      </div>
      {reading ? (
        <FieldConfidence id={`${id}-hint`} reading={reading} />
      ) : (
        <FieldHint id={`${id}-hint`} tone={hintTone}>
          {hint}
        </FieldHint>
      )}
    </div>
  );
}
