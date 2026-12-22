import { useCallback, useId, useMemo, useState, type ReactNode } from "react";
import { Tooltip } from "@base-ui/react/tooltip";
import { SidebarContext } from "./SidebarContext";
import { storeExpanded, useStoredExpanded } from "./sidebarStorage";
import { useNarrowViewport } from "./useNarrowViewport";
import { useToggleShortcut } from "./useToggleShortcut";
import { SkipLink } from "../../../shell/SkipLink";
import "../Sidebar.css";

/**
 * Holds whether the sidebar is expanded, for `Sidebar`, `SidebarTrigger` and
 * `useSidebar`. Uncontrolled by default, starting at `defaultExpanded`; pass
 * `expanded` and `onExpandedChange` to own the state, or `storageKey` to keep
 * the person's choice in the browser: another key shows its own choice, and a
 * default is never stored. `shortcut` toggles it from the keyboard with Cmd or
 * Ctrl (`b` unless set to `false`), and `skipLabel` renders the skip link that
 * jumps past the sidebar.
 */
export function SidebarProvider({
  defaultExpanded = true,
  expanded: controlledExpanded,
  onExpandedChange,
  storageKey,
  shortcut = "b",
  skipLabel,
  children,
}: {
  defaultExpanded?: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  storageKey?: string;
  shortcut?: string | false;
  /** The skip link, the first thing the keyboard reaches: it jumps past the sidebar to `AppShellContent`. */
  skipLabel?: string;
  children: ReactNode;
}) {
  const stored = useStoredExpanded(storageKey);
  // What the person chose on this page, under the key it was chosen for.
  const [chosen, setChosen] = useState<{ key: string | undefined; expanded: boolean }>();
  const ownExpanded = chosen && chosen.key === storageKey ? chosen.expanded : (stored ?? defaultExpanded);
  const expanded = controlledExpanded ?? ownExpanded;
  const mobile = useNarrowViewport();
  const [mobileOpen, setMobileOpen] = useState(false);
  const sidebarId = useId();

  if (!mobile && mobileOpen) setMobileOpen(false);

  const setExpanded = useCallback(
    (next: boolean) => {
      setChosen({ key: storageKey, expanded: next });
      storeExpanded(storageKey, next);
      onExpandedChange?.(next);
    },
    [storageKey, onExpandedChange],
  );

  const toggle = useCallback(() => {
    if (mobile) setMobileOpen((open) => !open);
    else setExpanded(!expanded);
  }, [mobile, expanded, setExpanded]);

  useToggleShortcut(shortcut, toggle);

  const state = useMemo(
    () => ({ expanded, setExpanded, mobile, mobileOpen, setMobileOpen, toggle, sidebarId }),
    [expanded, setExpanded, mobile, mobileOpen, toggle, sidebarId],
  );

  return (
    <SidebarContext.Provider value={state}>
      <Tooltip.Provider delay={300}>
        <div className="di-sb-layout" data-state={expanded ? "expanded" : "collapsed"}>
          {skipLabel ? <SkipLink label={skipLabel} /> : null}
          {children}
        </div>
      </Tooltip.Provider>
    </SidebarContext.Provider>
  );
}
