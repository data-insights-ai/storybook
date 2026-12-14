import { CircleExclamationPoint, TriangleExclamationPoint } from "lucide-react";
import { cx } from "../../../../internal/cx";
import { SealMark } from "../../../status/SealValue";
import "../Field/Field.css";

/**
 * How the one line under a field reads. A field says one thing at a
 * time, so this is a tone on the hint rather than a second prop that
 * could contradict it.
 *
 * `neutral` helps, `warn` tells what choosing here risks before anyone
 * chooses (the control stays valid), `sealed` is a resolved value the
 * register vouches for, `error` marks the control invalid and replaces
 * the help.
 */
export type HintTone = "neutral" | "warn" | "sealed" | "error";

/** The line under a control. Empty text renders nothing. */
export function FieldHint({ id, tone, children }: { id: string; tone: HintTone; children: string }) {
  if (children === "") return null;
  if (tone === "error") {
    return (
      <div className="di-field-hint is-error" id={id}>
        <CircleExclamationPoint aria-hidden />
        <span>{children}</span>
      </div>
    );
  }
  if (tone === "warn") {
    return (
      <div className="di-field-hint is-warn" id={id}>
        <TriangleExclamationPoint aria-hidden />
        <span>{children}</span>
      </div>
    );
  }
  if (tone === "sealed") {
    return (
      <div className="di-field-hint is-sealed" id={id}>
        <span className="di-field-hint-mark">
          <SealMark state="sealed" />
        </span>
        <span>{children}</span>
      </div>
    );
  }
  return (
    <div className={cx("di-field-hint")} id={id}>
      {children}
    </div>
  );
}
