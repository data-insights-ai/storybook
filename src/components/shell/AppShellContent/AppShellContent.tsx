import type { ReactNode } from "react";
import { cx } from "../../../internal/cx";
import { takeSlot } from "../../../internal/slots";
import "./AppShellContent.css";

/**
 * The page inside the app frame, below the `AppShellBar`. The skip link lands here.
 *
 * - **Use it** once per screen, as the last child of `SidebarInset`. Its direct
 *   children (`PageHeader`, a `Notice`, a `Panel`, a table) are spaced 24px apart.
 * - **Not** for a page outside the frame (an error route, the sign-in): a `Page`
 *   keeps the same frame on its own.
 *
 * `full` (the default) follows the window: lists, registers, dashboards and charts
 * use every column they are given, and `Page` keeps a record or a form at its
 * measure. `contained` stops widening at 1440px.
 *
 * `height="fill"` is for a view that scrolls itself (a conversation, a map,
 * a board): the page is exactly the window below the bar and never scrolls.
 * Its blocks above (a `Notice`, a `Loading`) take what they need and its
 * last child takes the rest, so that child scrolls in its own frame and
 * what stands at its foot (a composer) stays in view. On a phone the view
 * is the screen: no gutter and no gap, so the view and the lines above it
 * draw their own inset (`Notice inset="surface"`).
 *
 * An `AppShellFooter` among its direct children closes every page; a
 * `fill` page has none, because nothing follows a view that fills it.
 */
export function AppShellContent({
  width = "full",
  height = "auto",
  children,
}: {
  width?: "contained" | "full";
  /** `auto` grows with the page, which scrolls; `fill` is the window below the bar, and its last child fills it. */
  height?: "auto" | "fill";
  children: ReactNode;
}) {
  const [footer, page] = takeSlot(children, AppShellFooter);
  return (
    <main
      id="di-content"
      className={cx("di-content", width === "contained" && "is-contained", height === "fill" && "is-fill")}
      tabIndex={-1}
    >
      {page}
      {footer}
    </main>
  );
}

/**
 * What closes every page of the app, under its content: `note` says where
 * the data comes from or whose it is, the children are the links every page
 * carries (a `LinkRow` with `size="sm"`). Set apart by space and one fine
 * rule, in the hint size, so it never competes with the page.
 */
export function AppShellFooter({ note, children }: { note?: string; children?: ReactNode }) {
  return (
    <footer className="di-content-footer">
      {note ? <p className="di-content-footer-note">{note}</p> : null}
      {children}
    </footer>
  );
}
