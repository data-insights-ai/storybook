import { useEffect, useRef } from "react";
import { Button } from "../../../actions/Button";
import { Toast, ToastAction, ToastRegion } from "../Toast";
import { dismissToast, holdToast, setToastDuration, useCurrentToast } from "./toastStore";

/**
 * The receipts `toast()` shows, mounted once in the shell. Its region is a
 * polite live region from the start, so each receipt is announced once.
 * A receipt leaves after `duration` (six seconds), but not while the reader
 * points at it or a control in it has focus; a tap on a touch screen holds
 * it until it is dismissed (WCAG 2.2.1).
 */
export function Toasts({
  dismissLabel,
  duration = 6000,
  placement = "bottom",
}: {
  dismissLabel: string;
  duration?: number;
  /** As on `ToastRegion`: `top` where the bottom of the screen holds a composer or a Send button. */
  placement?: "bottom" | "top";
}) {
  const message = useCurrentToast();
  // The receipt a finger tapped: it stays until it is dismissed, whatever the pointer does after.
  const tapped = useRef<number | undefined>(undefined);
  useEffect(() => setToastDuration(duration), [duration]);
  const release = (id: number) => {
    if (tapped.current !== id) holdToast(id, false);
  };
  const dismiss = (id: number) => {
    tapped.current = undefined;
    holdToast(id, false);
    dismissToast();
  };
  return (
    <ToastRegion placement={placement}>
      {message ? (
        <div
          onPointerDown={(event) => {
            if (event.pointerType === "mouse") return;
            tapped.current = message.id;
            holdToast(message.id, true);
          }}
          onPointerEnter={() => holdToast(message.id, true)}
          onPointerLeave={() => release(message.id)}
          onFocus={() => holdToast(message.id, true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) release(message.id);
          }}
        >
          <Toast
            key={message.id}
            title={message.title}
            body={message.body ?? ""}
            auditId={message.auditId}
            dismissLabel={dismissLabel}
            onDismiss={() => dismiss(message.id)}
          >
            {message.action ? (
              <ToastAction>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    message.action?.onClick();
                    dismiss(message.id);
                  }}
                >
                  {message.action.label}
                </Button>
              </ToastAction>
            ) : null}
            {message.download ? (
              <ToastAction>
                <Button size="sm" variant="secondary" href={message.download.href} download>
                  {message.download.label}
                </Button>
              </ToastAction>
            ) : null}
          </Toast>
        </div>
      ) : null}
    </ToastRegion>
  );
}
