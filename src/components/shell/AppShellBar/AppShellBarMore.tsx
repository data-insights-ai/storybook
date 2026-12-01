import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { Popover } from "@base-ui/react/popover";
import { Ellipsis } from "lucide-react";
import type { OverlayHost } from "../../../internal/useOverlayHost";
import { Button } from "../../actions/Button";

export default function AppShellBarMore({
  moreLabel,
  takeFocusRef,
  open,
  onOpenChange,
  host,
  children,
}: {
  moreLabel: string;
  /** True when the button shown while this loaded had the focus: the trigger takes it over. */
  takeFocusRef: RefObject<boolean>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  host: OverlayHost;
  children: ReactNode;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!takeFocusRef.current) return;
    takeFocusRef.current = false;
    trigger.current?.focus({ preventScroll: true });
  }, [takeFocusRef]);
  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger
        ref={trigger}
        render={
          <Button variant="ghost" size="sm" iconOnly aria-label={moreLabel}>
            <Ellipsis aria-hidden />
          </Button>
        }
      />
      <Popover.Portal container={host.container}>
        <Popover.Positioner
          data-theme={host.theme}
          side="bottom"
          align="end"
          sideOffset={4}
          className="di-topbar-more-positioner"
        >
          <Popover.Popup className="di-topbar-more" aria-label={moreLabel}>
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
