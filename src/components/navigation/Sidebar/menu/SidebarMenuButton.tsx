import { lazy, Suspense, useCallback, useRef, type HTMLAttributes, type ReactNode } from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { ChevronsUpDown } from "lucide-react";
import { cx } from "../../../../internal/cx";
import { Badge } from "../../../status/Badge";
import { useSidebar, useSidebarRail } from "../state/SidebarContext";
import type { BadgeTone } from "./badgeTone";
import "./SidebarMenu.css";

/* Only the collapsed rail shows tooltips; loading them with the rail keeps
 * the tooltip and positioning code out of an expanded sidebar's first load. */
const SidebarRailTooltip = lazy(() => import("./SidebarRailTooltip"));

export type { BadgeTone };

export type SidebarMenuButtonProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  label: string;
  /** The leading icon: one lucide icon, as on `Button`. */
  children?: ReactNode;
  active?: boolean;
  badge?: string;
  badgeTone?: BadgeTone;
  href?: string;
  /** A router link element, e.g. `<Link to="/findings" />`; it receives the item's props and content. */
  render?: useRender.RenderProp;
  /**
   * The item opens a menu (a context switcher, say); a chevron after the label
   * says so. Hidden in the collapsed rail. Any other item closes the sheet the
   * sidebar is on a phone.
   */
  menu?: boolean;
};

/**
 * One sidebar item: its icon (the child) and `label`, a link with `href` or
 * `render`, otherwise a button. `active` marks the current page with
 * `aria-current`. In the collapsed rail only the icon shows and `label`
 * becomes its tooltip, with `badge` beside it; `menu` adds a chevron for an
 * item that opens a menu.
 */
export function SidebarMenuButton({
  label,
  children,
  active = false,
  badge,
  badgeTone = "neutral",
  href,
  render,
  menu = false,
  className,
  ...rest
}: SidebarMenuButtonProps) {
  const rail = useSidebarRail();
  const { mobile, setMobileOpen } = useSidebar();

  // In the rail the item stands in its tooltip, a new element each time the sidebar collapses or opens. The one that
  // goes away hands its focus on; its ref is released while it still stands in the page.
  const item = useRef<HTMLElement | null>(null);
  const focused = useRef(false);
  const hold = useCallback((element: HTMLElement | null) => {
    if (element === null) focused.current = item.current !== null && document.activeElement === item.current;
    else if (focused.current && document.activeElement !== element) element.focus({ preventScroll: true });
    item.current = element;
  }, []);

  const element = useRender({
    render,
    ref: hold,
    defaultTagName: href !== undefined ? "a" : "button",
    props: mergeProps(
      {
        className: cx("di-row", "di-sb-button", active && "di-row-current", className),
        // On a phone the sidebar is a sheet over the page; choosing an item is done with it.
        // An item that opens a menu has not been chosen yet.
        ...(mobile && !menu ? { onClick: () => setMobileOpen(false) } : {}),
        ...(href !== undefined ? { href } : {}),
        ...(href === undefined && render === undefined ? { type: "button" } : {}),
        "aria-current": active ? "page" : undefined,
        children: (
          <>
            {children ? <span className="di-sb-icon">{children}</span> : null}
            <span className="di-sb-label">{label}</span>
            {badge ? (
              <span className="di-sb-badge">
                <Badge tone={badgeTone}>{badge}</Badge>
              </span>
            ) : null}
            {menu ? (
              <span className="di-sb-trailing" aria-hidden>
                <ChevronsUpDown />
              </span>
            ) : null}
          </>
        ),
      },
      rest,
    ),
  });

  if (!rail) {
    return element;
  }
  return (
    <Suspense fallback={element}>
      <SidebarRailTooltip label={label} badge={badge} badgeTone={badgeTone}>
        {element}
      </SidebarRailTooltip>
    </Suspense>
  );
}
