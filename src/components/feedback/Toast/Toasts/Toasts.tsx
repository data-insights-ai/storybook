import { useEffect, useRef } from "react";
import { Button } from "../../../actions/Button";
import { Toast, ToastAction, ToastRegion } from "../Toast";
import { dismissReceipt, holdToast, setToastDuration, useCurrentToast } from "./toastStore";

/**
 * The receipts `toast()` shows, mounted once in the shell. Its region is a
 * polite live region from the start, so each receipt is announced once.
 * A receipt leaves after `duration` (six seconds), but not while the reader
 * points at it or a control in it has focus; a tap on a touch screen holds
 * it until it is dismissed (WCAG 2.2.1). When a receipt that has the focus
 * goes, the focus moves to the receipt that took its place, else back to
 * where it came from.
 *
 * A modal `Dialog` covers the region and makes it inert, and the time runs
 * on: a dialog that stays open after an action reports in itself (a `Notice`),
 * and shows its receipt as it closes.
 */
export function Toasts({
  dismissLabel,
  duration = 6000,
  placement = "bottom",
}: {
  dismissLabel: string;
  /** In milliseconds; `Infinity` keeps a receipt until it is dismissed. */
  duration?: number;
  /** As on `ToastRegion`: `top` where the bottom of the screen holds a composer or a Send button. */
  placement?: "bottom" | "top";
}) {
  const message = useCurrentToast();
  const id = message?.id;
  const box = useRef<HTMLDivElement>(null);
  const pointed = useRef(false);
  const focused = useRef(false);
  /** The receipt a finger tapped: it stays until it is dismissed, whatever the pointer does after. */
  const tapped = useRef<number | undefined>(undefined);
  /** What had the focus before a control in a receipt took it. */
  const before = useRef<EventTarget | null>(null);
  useEffect(() => setToastDuration(duration), [duration]);

  const hold = (id: number) => holdToast(id, pointed.current || focused.current || tapped.current === id);

  // A new receipt stands under the same pointer and takes over the focus of the one it replaced; a removed control
  // sends no blur, so `focused` still tells that the focus was in it.
  useEffect(() => {
    const lost = document.activeElement === null || document.activeElement === document.body;
    if (focused.current && lost) {
      const next = box.current?.querySelector(".di-toast-close") ?? before.current;
      focused.current = false;
      if (next instanceof HTMLElement && next.isConnected) next.focus({ preventScroll: true });
    }
    if (id === undefined) {
      pointed.current = false;
      before.current = null;
    } else if (pointed.current) holdToast(id, true);
  }, [id]);

  return (
    <ToastRegion placement={placement}>
      {message ? (
        <div
          ref={box}
          onPointerDown={(event) => {
            if (event.pointerType === "mouse") return;
            tapped.current = message.id;
            hold(message.id);
          }}
          onPointerEnter={() => {
            pointed.current = true;
            hold(message.id);
          }}
          onPointerLeave={() => {
            pointed.current = false;
            hold(message.id);
          }}
          onFocus={(event) => {
            const from = event.relatedTarget;
            if (from && !event.currentTarget.contains(from)) before.current = from;
            focused.current = true;
            hold(message.id);
          }}
          onBlur={(event) => {
            if (event.currentTarget.contains(event.relatedTarget)) return;
            focused.current = false;
            hold(message.id);
          }}
        >
          <Toast
            key={message.id}
            title={message.title}
            body={message.body ?? ""}
            auditId={message.auditId}
            dismissLabel={dismissLabel}
            onDismiss={() => dismissReceipt(message.id)}
          >
            {message.action ? (
              <ToastAction>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    message.action?.onClick();
                    dismissReceipt(message.id);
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
