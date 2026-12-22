import { Check, Copy, X } from "lucide-react";
import { useId, useRef } from "react";
import { Button } from "../Button";
import { useCopy } from "../CopyValue";
import "./SecretReveal.css";

/**
 * A secret shown once — an API key, an enrollment token — right after it is
 * made: why to copy it now, the whole value in a box of its own, and the one
 * button that copies it. The value reads left to right and stays selectable;
 * the button says it is copied for a moment. Where the browser refuses the
 * clipboard or has none (a page without https), the key is selected for the
 * reader's own copy key, and `failedLabel` says so.
 *
 * **When to use:** the answer that carries a secret the server will not show
 * again. **When not to:** a value that can be read again later (`CopyValue`).
 *
 * **Content:** `title` says what to do ("Copy the key now"), `body` why
 * ("This is the only time the key is shown…").
 *
 * **Accessibility:** the box is named by `label`; the copied word is read
 * from a polite live region, as is `failedLabel`.
 */
export function SecretReveal({
  title,
  body,
  label,
  value,
  copyLabel,
  copiedLabel,
  failedLabel = "",
}: {
  title: string;
  body: string;
  /** What the value is, such as "API key". */
  label: string;
  value: string;
  /** The button, such as "Copy key". */
  copyLabel: string;
  /** Said and shown once the value is on the clipboard, such as "Copied". */
  copiedLabel: string;
  /** Said and shown when it could not be copied, such as "Not copied. Select the key and copy it yourself." */
  failedLabel?: string;
}) {
  const id = useId();
  const secret = useRef<HTMLElement>(null);
  const { copied, failed, at, copy } = useCopy(value, secret);

  return (
    <section className="di-secret" aria-labelledby={id}>
      <h3 id={id} className="di-secret-title">
        {title}
      </h3>
      <p className="di-secret-body">{body}</p>
      <div className="di-secret-value" role="group" aria-label={label} dir="ltr">
        <code ref={secret}>{value}</code>
      </div>
      <Button variant="primary" onClick={() => void copy()}>
        {copied ? <Check aria-hidden /> : failed ? <X aria-hidden /> : <Copy aria-hidden />}
        {copied ? copiedLabel : copyLabel}
      </Button>
      <span className={failed ? "di-secret-failed" : "di-sr"} aria-live="polite">
        <span key={at}>{copied ? copiedLabel : failed ? failedLabel : ""}</span>
      </span>
    </section>
  );
}
