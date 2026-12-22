import { Check, Copy, X } from "lucide-react";
import { useRef } from "react";
import { addressBreaks, spaceBreaks } from "../../../internal/addressBreaks";
import { cx } from "../../../internal/cx";
import { useCopy } from "./useCopy";
import "./CopyValue.css";

/**
 * An identifier someone will paste elsewhere — an id, a key, a URL — with
 * the button that copies it. The value stays selectable text; the button
 * only saves the selection. `copiedLabel` is announced, and the icon turns
 * to a check for a moment. Where the browser refuses the clipboard or has
 * none (a page without https), the icon turns to a cross, the value is
 * selected for the reader's own copy key, and `failedLabel` says so.
 *
 * **When to use:** a value a person copies: an organization id, a webhook
 * URL, a key fingerprint. **When not to:** a value nobody pastes (plain
 * text or `Fact mono`); a secret shown once (a field with its own reveal).
 *
 * **Content:** the whole value, never cut. A long one wraps only at its
 * boundaries (after "//", before "/", ".", "-", "?", "&", "="), so no word
 * of a URL is split; a run with no boundary, such as a hash, wraps where it
 * must. In a `FactList layout="columns"` a value longer than a column (a URL)
 * sits in a `Fact wide`, which takes the whole row; an id keeps its column.
 * A value of several lines (a command, a configuration) keeps its lines and
 * their indent, and wraps only at spaces, so an id such as a CVE ID stays
 * whole.
 *
 * **Accessibility:** the button is named by `copyLabel`; the copied word is
 * read from a polite live region. On a touch screen its hit area is 44px.
 */
export function CopyValue({
  value,
  copyLabel,
  copiedLabel,
  failedLabel = "",
  mono = true,
  className,
}: {
  value: string;
  /** The button's accessible name, e.g. "Copy organization ID". */
  copyLabel: string;
  /** Said once the value is on the clipboard, e.g. "Copied". */
  copiedLabel: string;
  /** Shown and said when the value could not be copied, e.g. "Not copied. Select it and copy it yourself." */
  failedLabel?: string;
  /** Identifiers run in the mono track. */
  mono?: boolean;
  className?: string;
}) {
  const text = useRef<HTMLSpanElement>(null);
  const { copied, failed, at, copy } = useCopy(value, text);
  const lines = value.includes("\n");

  return (
    <span className={cx("di-copy", className)}>
      <span ref={text} className={cx("di-copy-value", mono && "di-mono", lines && "is-lines")}>
        {lines ? spaceBreaks(value) : addressBreaks(value)}
      </span>
      <button
        type="button"
        className="di-copy-button di-hit"
        aria-label={copyLabel}
        title={copyLabel}
        onClick={() => void copy()}
      >
        {copied ? <Check aria-hidden /> : failed ? <X aria-hidden /> : <Copy aria-hidden />}
      </button>
      <span className={failed ? "di-copy-failed" : "di-sr"} aria-live="polite">
        <span key={at}>{copied ? copiedLabel : failed ? failedLabel : ""}</span>
      </span>
    </span>
  );
}
