import type { ReactNode } from "react";
import { X } from "lucide-react";
import { cx } from "../../../internal/cx";
import { SealMark } from "../../status/SealValue";
import "./Toast.css";

/**
 * A receipt, not an escape hatch. The action already ran and was already
 * confirmed; this reports what happened and carries the audit id that
 * authorised it. There is no undo here — a reversal is its own action,
 * with its own confirmation.
 */
export function Toast({
  title,
  body,
  auditId = "",
  onDismiss,
  dismissLabel,
  className,
  children,
}: {
  title: string;
  body: string;
  /** The id of the confirmation that authorised the action. Empty means none. */
  auditId?: string;
  onDismiss: () => void;
  dismissLabel: string;
  /** Takes `is-leaving` while the caller plays the exit before unmounting. */
  className?: string;
  /** Holds one `ToastAction`, for example “View record”. */
  children?: ReactNode;
}) {
  return (
    <div className={cx("di-toast", className)}>
      <SealMark state="sealed" className="di-toast-seal" />
      <div className="di-toast-copy">
        <p className="di-toast-title">{title}</p>
        <p className="di-toast-body">{body}</p>
        {auditId === "" ? null : <p className="di-toast-audit">{auditId}</p>}
      </div>
      {children}
      <button type="button" className="di-toast-close" aria-label={dismissLabel} onClick={onDismiss}>
        <X aria-hidden />
      </button>
    </div>
  );
}

/** The trailing control on a receipt. Never an undo — a reversal is its own action. */
export function ToastAction({ children }: { children: ReactNode }) {
  return <div className="di-toast-action">{children}</div>;
}

/**
 * Where receipts appear: fixed at the bottom of the view, or at its top. It is a polite
 * live region from the start, mounted before any receipt, so a receipt that
 * appears in it is announced once, by every screen reader. Holds the current
 * Toast, or nothing.
 */
export function ToastRegion({
  placement = "bottom",
  children,
  className,
}: {
  /** `bottom` (above an on-screen keyboard), or `top` where the bottom holds a composer or a Send button. */
  placement?: "bottom" | "top";
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx("di-toast-region", placement === "top" && "is-top", className)}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {children}
    </div>
  );
}
