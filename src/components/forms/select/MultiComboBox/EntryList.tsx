import { CircleExclamationPoint, X } from "lucide-react";
import { cx } from "../../../../internal/cx";

/**
 * The entries standing in the field, each with its remove button. An entry
 * `isValid` rejects stays, marked, and `invalidLabel` is read after it.
 * `onRemove` hears whether a key pressed the button, since the focus was then
 * on it.
 */
export function EntryList({
  entries,
  isValid,
  invalidLabel,
  removeLabel,
  onRemove,
  disabled,
}: {
  entries: readonly { value: string; label: string }[];
  isValid: (value: string) => boolean;
  invalidLabel: string;
  removeLabel: (label: string) => string;
  onRemove: (value: string, byKey: boolean) => void;
  disabled: boolean;
}) {
  return (
    <ul className="di-token-list">
      {entries.map(({ value, label }) => {
        const ok = isValid(value);
        return (
          <li key={value} className={cx("di-token", !ok && "is-invalid")}>
            {ok ? null : <CircleExclamationPoint className="di-token-mark" aria-hidden />}
            <span className="di-token-text">{label}</span>
            {ok || invalidLabel === "" ? null : <span className="di-sr">{invalidLabel}</span>}
            <button
              type="button"
              className="di-token-remove di-hit"
              aria-label={removeLabel(label)}
              disabled={disabled}
              onClick={(event) => onRemove(value, event.detail === 0)}
            >
              <X aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
