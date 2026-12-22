import { Children, isValidElement, type ReactNode } from "react";
import { useRender } from "@base-ui/react/use-render";
import { ChevronRight } from "lucide-react";
import { withAddressBreaks } from "../../../internal/addressBreaks";
import { cx } from "../../../internal/cx";
import { unwrapped } from "../../../internal/slots";
import { surfaceClass } from "../../../internal/surface";
import { MetaLine } from "../../text/MetaLine";
import "./RecordCard.css";

/**
 * One record: what it is, its state, and what is on record against it.
 * `card` stands on its own surface (a source, a watched entity, a measured
 * value with an insight); `row` is one line in a list of records (a
 * session, a member), without a surface of its own.
 *
 * `title` is read as text, so it is a prop. Everything else can hold a
 * component, so it is a slot. The mark, the badge beside the name, the
 * state, the actions, the count and the detail are placed in the head
 * whatever order they are written in; the body slots follow in the order
 * written, the footer last. A slot that comes or goes (a badge once the
 * record is read, a state) leaves the others mounted, their focus with them.
 *
 * A record that opens its own page takes `href`, or a router's link in
 * `render`; one that opens in a side `Dialog` takes a `<button>` in
 * `render`. The title becomes the link or button and the whole record its target,
 * tinted on hover and ringed on focus. A row without `RecordActions` ends
 * in a chevron, because a touch screen has no hover to show it. Controls
 * in `RecordActions`, `RecordInsight`, `RecordFooter` and the body keep
 * their own press above the link.
 *
 * On a narrow record the name keeps its line: the state moves under it,
 * and so do the labelled actions, which wrap there onto as many lines as
 * they need; a control that is only an icon (a play button, a menu, the
 * chevron) stays at the record's end, beside the name.
 */
export function RecordCard(props: RecordCardProps) {
  const { title, description, lang, heading = 2, layout = "card", className, href, render, children } = props;
  const slot = { mark: [], badge: [], under: [], end: [], body: [], footer: [] } as Record<string, ReactNode[]>;
  let hasActions = false;
  for (const child of unwrapped(children)) {
    if (!isValidElement(child)) slot.body.push(child);
    else if (child.type === RecordMark) slot.mark.push(child);
    else if (child.type === RecordBadge) slot.badge.push(child);
    else if (child.type === RecordCount || child.type === RecordDetail) slot.under.push(child);
    else if (child.type === RecordStatus || child.type === RecordActions) {
      slot.end.push(child);
      if (child.type === RecordActions) hasActions = true;
    } else if (child.type === RecordFooter) slot.footer.push(child);
    else slot.body.push(child);
  }
  const linked = href !== undefined || render !== undefined;
  const routed = useRender({ render: render ?? <span />, props: { className: "di-record-link", children: title } });
  const name = !linked ? (
    title
  ) : render !== undefined ? (
    routed
  ) : (
    <a className="di-record-link" href={href}>
      {title}
    </a>
  );
  if (linked && layout === "row" && !hasActions) {
    // The chevron is part of the link's target, not a control: it is not lifted above the link.
    slot.end.push(<ChevronRight key="go" className="di-record-go" aria-hidden />);
  }
  const Title = heading === false ? "p" : (`h${heading}` as const);
  const titled = (
    <Title className="di-record-title" lang={lang}>
      {name}
    </Title>
  );
  const Root = layout === "card" ? "article" : "div";
  return (
    <Root
      className={cx(
        layout === "card" && surfaceClass({ padded: false }),
        "di-record",
        `di-record-${layout}`,
        linked && "is-linked",
        className,
      )}
    >
      <div className="di-record-head">
        {slot.mark}
        <div className="di-record-name">
          <div className="di-record-title-line">
            {titled}
            {slot.badge}
          </div>
          {slot.under}
          {description ? <p className="di-record-description">{description}</p> : null}
        </div>
        {slot.end.length > 0 ? <div className="di-record-end">{slot.end}</div> : null}
      </div>
      {slot.body}
      {slot.footer}
    </Root>
  );
}

type RecordCardCommon = {
  title: string;
  /**
   * One or two sentences under the name, in the reading face: what a
   * channel is for, a message's opening line. Facts (an address, a size, a
   * date) are `RecordDetail`, in the meta track; a sentence never is.
   */
  description?: string;
  /** The title's language when it is data in another language than the page: an English CVE title on a German page. */
  lang?: string;
  /** The title's heading level in the page outline; `false` when the record is not a section (a row in a list). */
  heading?: 2 | 3 | false;
  layout?: "card" | "row";
  className?: string;
  /**
   * Head: `RecordMark`, `RecordBadge`, `RecordStatus`, `RecordActions`,
   * `RecordCount`, `RecordDetail`. Body: `RecordValue`, `RecordBody`, `RecordLines`, a
   * `FactList`, `RecordInsight`. Foot: `RecordFooter`.
   */
  children?: ReactNode;
};

/**
 * `href` opens the record's page in a plain `<a>`; a router's link goes in
 * `render` and renders the `<a>` itself. A record takes one or neither.
 */
type RecordCardProps = RecordCardCommon &
  (
    | { href?: undefined; render?: undefined }
    | { href: string; render?: never }
    | { href?: never; render: useRender.RenderProp }
  );

/** The icon tile, avatar or seal at the start of the head. */
export function RecordMark({ children }: { children: ReactNode }) {
  return <div className="di-record-mark">{children}</div>;
}

/**
 * Beside the name, on its line: a short label for the reader, a `Badge`
 * such as "new" on what they have not opened yet, or "beta". Not the
 * record's state, which is `RecordStatus` at the end. When the name fills
 * the line, the badge wraps under it.
 */
export function RecordBadge({ children }: { children: ReactNode }) {
  return <div className="di-record-badge">{children}</div>;
}

/** The state pill at the end of the head: "running", "this device", "ai insight". */
export function RecordStatus({ children }: { children: ReactNode }) {
  return <div className="di-record-status">{children}</div>;
}

/** The record's own controls at the end of the head: a menu, "End session". Under the name on a narrow record, they wrap. */
export function RecordActions({ children }: { children: ReactNode }) {
  return <div className="di-record-actions">{children}</div>;
}

/** Text as a line of facts, a value set into it included (`{n} editions · week 24`); a component as it is. */
function facts(children: ReactNode) {
  const parts = Children.toArray(children);
  return parts.some(isValidElement) ? children : <MetaLine items={parts.join("")} />;
}

/** How much the record holds, under its title. A slot: a count is a measured value and may arrive sealed. */
export function RecordCount({ children }: { children: ReactNode }) {
  return <p className="di-record-count">{children}</p>;
}

/**
 * The line under the title: an address, when it was last seen. Text
 * breaks only between its " · " items, so a timestamp never splits. It is
 * drawn in the meta track, so a sentence goes in the record's `description`.
 */
export function RecordDetail({ children }: { children: ReactNode }) {
  return <p className="di-record-detail">{facts(children)}</p>;
}

/**
 * What the record resolves to, under the head: an address, a hash, a count.
 * A long address wraps only at its boundaries ("/", ".", "-"), never inside a word.
 */
export function RecordValue({ children }: { children: ReactNode }) {
  return <div className="di-record-value">{withAddressBreaks(children)}</div>;
}

/** The measurement: a `Figure` and, beside it, what it is read against (a `Sparkline`); or one block (a `TechnicalDetails`), which spans the record. */
export function RecordBody({ children }: { children: ReactNode }) {
  return <div className="di-record-body">{children}</div>;
}

/** The lines that make the record up. Holds `RecordLine`. */
export function RecordLines({ children }: { children: ReactNode }) {
  return (
    // role="list": Safari drops the list role from a <ul> whose markers are styled away.
    <ul className="di-record-lines" role="list">
      {children}
    </ul>
  );
}

/**
 * One line in a `RecordLines` list: the entry and, as its children, the
 * detail after it, which may hold a component such as a `TooltipTarget`
 * for a name.
 */
export function RecordLine({ primary, children }: { primary: string; children: ReactNode }) {
  return (
    <li>
      <span className="di-record-line-primary">{primary}</span>
      <span className="di-record-line-detail">{children}</span>
    </li>
  );
}

/**
 * What a model read into the record, in place: the claim, the ground it
 * rests on (`RecordBasis`) and the actions an operator may take, each
 * still going through its own confirmation. A step of tone inside the
 * card, quieter than the measurement; the head's
 * `StatusPill tone="inferred"` names it. The first action is the one asked for.
 */
export function RecordInsight({ body, children }: { body: string; children?: ReactNode }) {
  const basis: ReactNode[] = [];
  const actions: ReactNode[] = [];
  for (const child of unwrapped(children)) {
    if (isValidElement(child) && child.type === RecordBasis) basis.push(child);
    else actions.push(child);
  }
  return (
    <div className={cx(surfaceClass({ plane: "inset" }), "di-record-insight")}>
      <p className="di-record-insight-body">{body}</p>
      {basis}
      {actions.length > 0 ? <div className="di-record-insight-actions">{actions}</div> : null}
    </div>
  );
}

/** Where an insight comes from: the sources and the confidence it rests on. Text breaks only between its " · " items. */
export function RecordBasis({ children }: { children: ReactNode }) {
  return <p className="di-record-basis">{facts(children)}</p>;
}

/** The foot of the card: a timestamp, a source, one way on. */
export function RecordFooter({ children }: { children: ReactNode }) {
  return <footer className="di-record-footer">{children}</footer>;
}
