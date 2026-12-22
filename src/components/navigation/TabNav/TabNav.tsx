import { useId, useRef, type AnchorHTMLAttributes, type ReactNode } from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cx } from "../../../internal/cx";
import { useActiveInView } from "../../../internal/useActiveInView";
import { useScrollEdges } from "../../../internal/useScrollEdges";
import { TabCount } from "../tabStrip";
import "./TabNav.css";

/**
 * Tabs that are places: the sections of one record or settings page, each
 * with its own URL, so a tab can be bookmarked, shared and reached with
 * Back.
 *
 * - **Use it** for a record's detail page split into sections (overview,
 *   members, settings), each its own route. `orientation="vertical"` for a
 *   page of more sections than a strip holds at a phone's width (a settings
 *   page of ten), in `TabNavGroup`s and inside `PageSections`.
 * - **Not** for views that need no address (`Tabs`), or for the app's
 *   sections (`Sidebar`).
 *
 * Anatomy: a `nav` of `TabNavLink`s, each a label and an optional count.
 * Horizontal, it looks like `Tabs` (one shared strip): the current link
 * carries the ink mark on the baseline, and a strip wider than its frame
 * scrolls with the current link in view. Vertical, it is a column of rows:
 * the current one carries the selection tint and the navy edge at its
 * start, a long label takes a second line, and `TabNavGroup`s name runs of
 * links.
 *
 * Accessibility: a `nav` named by `label`; each link is a tab stop, and
 * the current one has `aria-current="page"`; a group is a `group` named by
 * its label. On a touch screen each link is 44px tall.
 */
export function TabNav({
  label,
  orientation = "horizontal",
  className,
  children,
}: {
  label: string;
  /** `vertical`: a column of grouped rows, for a page of many sections. */
  orientation?: "horizontal" | "vertical";
  className?: string;
  /** `TabNavLink`s; vertical, optionally in `TabNavGroup`s. */
  children: ReactNode;
}) {
  if (orientation === "vertical") {
    return (
      <nav aria-label={label} className={cx("di-tabnav-column", className)}>
        {children}
      </nav>
    );
  }
  return (
    <Strip label={label} className={className}>
      {children}
    </Strip>
  );
}

/** The horizontal `TabNav`: apart, so what follows its scrolling starts with the strip, not with the column before it. */
function Strip({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const strip = useRef<HTMLElement>(null);
  useActiveInView(strip);
  const [, edges] = useScrollEdges(strip);
  return (
    <nav
      ref={strip}
      aria-label={label}
      className={cx("di-tabs", edges.start && "is-more-start", edges.end && "is-more-end", className)}
    >
      {children}
    </nav>
  );
}

/**
 * A named run of links in a vertical `TabNav`: "Account", "AI", "Privacy".
 * The label is a mono caption over its links; the group is named by it.
 */
export function TabNavGroup({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="di-tabnav-group">
      <span id={id} className="di-tabnav-group-label">
        {label}
      </span>
      {children}
    </div>
  );
}

export type TabNavLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> & {
  active?: boolean;
  badge?: string;
  /** Render a router link instead of a plain `<a>`, e.g. `render={<Link to="/a" />}`. */
  render?: useRender.RenderProp;
  children: ReactNode;
};

/**
 * One tab of a `TabNav`: a link, or a router link through `render`. `active`
 * marks the current page with `aria-current="page"`; `badge` is a count after
 * the label.
 */
export function TabNavLink({ active = false, badge, render, className, children, ...rest }: TabNavLinkProps) {
  return useRender({
    render,
    defaultTagName: "a",
    props: mergeProps(
      {
        className: cx("di-tab", active && "is-active", className),
        "aria-current": active ? "page" : undefined,
        children: (
          <>
            {children}
            {badge === undefined ? null : <TabCount>{badge}</TabCount>}
          </>
        ),
      },
      rest,
    ),
  });
}
