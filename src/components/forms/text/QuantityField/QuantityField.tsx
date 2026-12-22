import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { cx } from "../../../../internal/cx";
import { FieldHint, type HintTone } from "../../field/FieldHint";
import type { LabelTrack } from "../../field/Field";
import { FieldLabel } from "../../field/FieldLabel";
import "../../field/Field/Field.css";
import "./QuantityField.css";

/**
 * A whole number between `min` and `max`, stepped with − and + or typed.
 * Only a valid number reaches `onChange`; while the typed text is not one,
 * the field shows `invalidHint`, keeps the last valid value and does not
 * submit its form on Enter. In a table
 * whose column already names the value, `hideLabel` keeps the label for
 * screen readers only.
 */
const whole = /^\s*-?\d+\s*$/;

/** A value that is no number stands as an empty field. */
const written = (value: number) => (Number.isNaN(value) ? "" : String(value));

export function QuantityField({
  id,
  label,
  hideLabel = false,
  labelTrack = "record",
  required = false,
  value,
  onChange,
  min = 1,
  max = 10000,
  decrementLabel,
  incrementLabel,
  invalidHint,
  hint = "",
  hintTone = "neutral",
  disabled = false,
  className,
}: {
  id: string;
  label: string;
  /** The label is read out but not shown, e.g. under a table column header. */
  hideLabel?: boolean;
  labelTrack?: LabelTrack;
  required?: boolean;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Accessible names of the − and + buttons. */
  decrementLabel: string;
  incrementLabel: string;
  /** Shown while the typed text is not a whole number from `min` to `max`. */
  invalidHint: string;
  /** The line under the field when the text is valid. Empty means none. */
  hint?: string;
  hintTone?: HintTone;
  disabled?: boolean;
  className?: string;
}) {
  const [text, setText] = useState(written(value));
  const [seen, setSeen] = useState(value);
  if (!Object.is(value, seen)) {
    setSeen(value);
    setText(written(value));
  }

  const accepts = (typed: string) => whole.test(typed) && Number(typed) >= min && Number(typed) <= max;
  const valid = accepts(text);
  const line = valid ? hint : invalidHint;
  const tone = valid ? hintTone : "error";
  const invalid = line !== "" && tone === "error";
  const step = (by: number) => {
    const next = Number.isNaN(value) ? min : Math.min(max, Math.max(min, value + by));
    setText(String(next));
    if (next !== value) onChange(next);
  };

  return (
    <div className={cx("di-field", "di-quantity", className)}>
      <FieldLabel htmlFor={id} label={label} labelTrack={labelTrack} hideLabel={hideLabel} required={required} />
      <div className="di-quantity-group">
        <button
          type="button"
          className="di-quantity-step"
          aria-label={decrementLabel}
          aria-controls={id}
          disabled={disabled}
          // Not `disabled`: the press that reaches the limit would lose the focus.
          aria-disabled={value <= min || undefined}
          onClick={() => step(-1)}
        >
          <Minus aria-hidden />
        </button>
        <input
          id={id}
          className="di-control di-control-mono di-quantity-input"
          inputMode="numeric"
          role="spinbutton"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={Number.isNaN(value) ? undefined : value}
          aria-invalid={invalid || undefined}
          aria-required={required || undefined}
          aria-describedby={line === "" ? undefined : `${id}-hint`}
          disabled={disabled}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (accepts(e.target.value)) onChange(Number(e.target.value));
          }}
          onBlur={() => setText(written(value))}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp") {
              e.preventDefault();
              step(1);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              step(-1);
            } else if (e.key === "Enter" && !valid) e.preventDefault();
          }}
        />
        <button
          type="button"
          className="di-quantity-step"
          aria-label={incrementLabel}
          aria-controls={id}
          disabled={disabled}
          aria-disabled={value >= max || undefined}
          onClick={() => step(1)}
        >
          <Plus aria-hidden />
        </button>
      </div>
      <FieldHint id={`${id}-hint`} tone={tone}>
        {line}
      </FieldHint>
    </div>
  );
}
