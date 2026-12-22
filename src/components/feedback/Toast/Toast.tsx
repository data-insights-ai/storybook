import { Children, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cx } from "../../../internal/cx";
import { useTopModal } from "../../../internal/openModals";
import { SealMark } from "../../status/SealValue";
import { useToastLift } from "./useToastLift";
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

/** In the top layer, over the dialog it stands in. */
const showOnTop = (region: HTMLElement | null) => {
  if (region && !region.matches(":popover-open")) region.showPopover();
};

/**
 * Where receipts appear: fixed at the bottom of the view, or at its top. It is a polite
 * live region from the start, mounted before any receipt, so a receipt that
 * appears in it is announced once, by every screen reader. Holds the current
 * Toast, or nothing.
 *
 * At the bottom it stands above an on-screen keyboard and above a bar of the
 * product's own that carries `data-toasts-above` (a composer, a player, a
 * cookie bar): while a receipt is shown, the region measures the bar and
 * follows its size. `--di-toast-offset` is the gap above it.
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
  const dialog = useTopModal();
  const lift = useToastLift(placement === "bottom" && Children.count(children) > 0, dialog);
  const region: HTMLAttributes<HTMLDivElement> = {
    className: cx("di-toast-region", placement === "top" && "is-top", className),
    style: lift > 0 ? ({ "--di-toast-lift": `${lift}px` } as CSSProperties) : undefined,
    role: "status",
    "aria-live": "polite",
    "aria-atomic": "true",
  };
  // Both regions stand before a receipt comes, so it is announced in either.
  return (
    <>
      <div {...region}>{dialog ? null : children}</div>
      {dialog
        ? createPortal(
            <div {...region} ref={showOnTop} popover="manual">
              {children}
            </div>,
            dialog,
          )
        : null}
    </>
  );
}
