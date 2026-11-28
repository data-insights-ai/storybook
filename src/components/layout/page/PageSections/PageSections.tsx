import { type AnchorHTMLAttributes, type ReactNode } from "react";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { ChevronLeft } from "lucide-react";
import "./PageSections.css";

/**
 * A page of many sections, each its own route: a vertical `TabNav` beside
 * the open section. A settings page of ten sections or more, where a strip
 * would scroll most of its tabs out of sight.
 *
 * - **Use it** under the page's `PageHeader`, with `PageSectionsNav`
 *   holding a `TabNav orientation="vertical"` and `PageSectionsMain` the
 *   open section's route.
 * - **Not** for a record of three to five sections (`TabNav` as a strip),
 *   or for a list beside the record it opens (`Split variant="list"`).
 *
 * Where the page is 720px wide or wider, the navigation stands in a column
 * at the start and stays in view while the section scrolls. Narrower, it
 * shows one of the two: `view="nav"` the navigation alone (the page's
 * address without a section), `view="section"` the section alone, under
 * its `PageSectionsBack` link to the navigation. The page decides by its
 * own width, not the window's, so an open sidebar counts.
 */
export function PageSections({
  view = "section",
  children,
}: {
  /** What a narrow page shows: the navigation or the open section. */
  view?: "nav" | "section";
  /** One `PageSectionsNav` and one `PageSectionsMain`. */
  children: ReactNode;
}) {
  return (
    <div className="di-page-sections" data-view={view}>
      <div className="di-page-sections-grid">{children}</div>
    </div>
  );
}

/** The column of the page's sections: a `TabNav orientation="vertical"`. */
export function PageSectionsNav({ children }: { children: ReactNode }) {
  return <div className="di-page-sections-nav">{children}</div>;
}

/** The open section: optionally a `PageSectionsBack` first, then the section. */
export function PageSectionsMain({ children }: { children: ReactNode }) {
  return <div className="di-page-sections-main">{children}</div>;
}

export type PageSectionsBackProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> & {
  /** Render a router link instead of a plain `<a>`, e.g. `render={<Link to="/settings" />}`. */
  render?: useRender.RenderProp;
  /** The link's text: where it leads, such as "All settings". */
  children: string;
};

/**
 * The way back to the navigation on a narrow page: a link to the page's
 * address without a section. Hidden while the navigation stands beside
 * the section.
 */
export function PageSectionsBack({ render, children, ...rest }: PageSectionsBackProps) {
  return useRender({
    render,
    defaultTagName: "a",
    props: mergeProps(
      {
        className: "di-page-sections-back",
        children: (
          <>
            <ChevronLeft aria-hidden />
            {children}
          </>
        ),
      },
      rest,
    ),
  });
}
