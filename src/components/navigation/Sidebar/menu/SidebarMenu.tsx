import type { ReactNode } from "react";
import "./SidebarMenu.css";

/**
 * A list of sidebar items, each a `SidebarMenuItem`.
 */
export function SidebarMenu({ children }: { children: ReactNode }) {
  return <ul className="di-sb-menu">{children}</ul>;
}

/**
 * One entry in a `SidebarMenu`, holding a `SidebarMenuButton` and, after
 * it, an optional `SidebarMenuAction`.
 */
export function SidebarMenuItem({ children }: { children: ReactNode }) {
  return <li className="di-sb-menu-item">{children}</li>;
}

/**
 * The item's action, written after its `SidebarMenuButton`: one `Menu` whose
 * trigger is an icon-only small ghost `Button`. It shares one slot at the
 * row's end with the item's badge: the badge shows at rest, the action on
 * hover, while focus is in the item and while its menu is open. Hidden in
 * the collapsed rail and on a touch screen, which has no hover; what it
 * offers needs another way there.
 */
export function SidebarMenuAction({ children }: { children: ReactNode }) {
  return <div className="di-sb-menu-action">{children}</div>;
}
