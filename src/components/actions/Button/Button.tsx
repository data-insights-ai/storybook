import type { AnchorHTMLAttributes, ButtonHTMLAttributes, Ref } from "react";
import type { useRender } from "@base-ui/react/use-render";
import { cx } from "../../../internal/cx";
import { renderInto } from "../../../internal/renderInto";
import { useShortcutKeys } from "../../../internal/shortcutKeys";
import { Badge } from "../../status/Badge";
import { Kbd } from "../../text/Kbd";
import "../../text/TextLink/TextLink.css";
import "./Button.css";

type Variant = "primary" | "secondary" | "ghost" | "link" | "danger" | "seal" | "inferred";
/** A button's role in the layout, not the density: density scales every size. */
type Size = "sm" | "md" | "lg" | "field";

type Common = {
  /**
   * `seal` is a brand moment, not an operational action: sign-in, an empty
   * or onboarding state, issuing a licence or a certificate. Never in an
   * operational view, where gold marks the one thing; there, rotating a key
   * or sealing an entry is `primary` or `secondary`.
   *
   * `ghost` is a quiet button among other controls: no frame and no
   * underline, a ground on hover. `link` is drawn as a `TextLink` (ink,
   * underlined in the selection navy, the size of its line) for an action that
   * reads as a word: beside a field, under a form, in a sentence. A link
   * takes no `size`, `iconOnly` or `badge`, and draws no key cap or spinner.
   *
   * `danger` is destructive. Where it opens the question (a toolbar, a row,
   * a `DangerAction`) it reads as a normal control until hovered; in a
   * `DialogFooter` or `ProposalActions`, where it answers the question, it
   * is the final commit and filled red. Disabled, it looks like any other
   * disabled control.
   */
  variant?: Variant;
  /**
   * `sm` in a row of buttons alone (a table row's actions), `md` the standard and beside any field, `lg` a sign-in or
   * a brand page. `field` stands as tall as a field, for a button inside a field's frame (a composer's send, a search's
   * submit): on a touch screen that is the 44px target itself.
   */
  size?: Size;
  /** A square control: a filter, a pagination arrow, a kebab. */
  iconOnly?: boolean;
  /**
   * Swaps the icon for a spinner and blocks the press: `onClick` and the key,
   * pointer, mouse, double-click and touch press handlers do not run. The button stays focusable
   * (`aria-disabled`, not `disabled`), so a person who pressed it keeps
   * their place while it works and a screen reader hears it busy.
   */
  loading?: boolean;
  /** The label may run onto more lines, for one that names a record ("New key for …") and is as long as its name. */
  wrap?: boolean;
  disabled?: boolean;
  /**
   * The page key that presses it: `n` for the primary create action, `e`
   * for Edit, `/` for a search. The key shows beside the label and in the
   * shortcut help. The page answers these three; any other key is only
   * shown, and the product listens for it itself.
   */
  shortcut?: string;
  /**
   * A count drawn after the icon, such as unread notifications: a number
   * (more than 99 draws "99+") or the text to draw. `0` draws nothing. The
   * button's name says the drawn count, as it is drawn, after its label.
   */
  badge?: number | string;
  /**
   * The word after the count in the button's name: `"unread"` makes
   * "Notifications, 3 unread", and "Notifications, 99+ unread" for 128, so
   * the name holds the text that is seen (WCAG 2.5.3). Pass the word for
   * the real count where the language changes it ("1 new message").
   */
  badgeUnit?: string;
};

/**
 * `href` decides the element, the way it does on `Breadcrumb` and
 * `TextLink`: no `href` is a `<button>` that acts, an `href` is an `<a>`
 * that navigates. A router's link component goes in `render` and renders
 * the `<a>` itself, so the button's look goes onto the router's link. There
 * is no `as` and no `asChild` — a second way to say the same thing, and
 * neither of them can make `href` mandatory on the link.
 */
type ButtonProps = Common &
  ButtonHTMLAttributes<HTMLButtonElement> & { href?: never; render?: never; ref?: Ref<HTMLButtonElement> };
type LinkProps = Common & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "type"> & { href: string; render?: never };
type RenderProps = Common &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "type" | "href"> & { href?: never; render: useRender.RenderProp };

const drawn = (badge: number | string | undefined) => {
  if (badge === undefined || badge === 0 || badge === "") return null;
  return typeof badge === "number" && badge > 99 ? "99+" : String(badge);
};

/*
 * What a native `disabled` would hold back from a busy button or a blocked
 * link besides the click.
 */
const unpressed: Partial<ButtonHTMLAttributes<HTMLButtonElement>> = {
  onKeyDown: undefined,
  onKeyUp: undefined,
  onPointerDown: undefined,
  onPointerUp: undefined,
  onMouseDown: undefined,
  onMouseUp: undefined,
  onDoubleClick: undefined,
  onTouchStart: undefined,
  onTouchEnd: undefined,
};

/**
 * Navy acts, paper waits. Solid navy is the only filled control in a
 * view, so there is never a question which button commits. After dark
 * the fill turns paper-white, because navy cannot act against a navy ground.
 *
 * **When to use:** the action the view exists for (`primary`, one per
 * view), the actions beside it (`secondary`), quiet actions among other
 * controls (`ghost`), an action that reads as a word (`link`).
 * **When not to:** going to another page from running text (`TextLink`
 * with `href`); a choice that stays set (`ChoiceGroup`, `Switch`); a row's
 * many actions (`Menu`).
 *
 * The icon is the first child. An icon-only button needs `aria-label`.
 *
 * **Long labels:** a label keeps one line, and is written short. One that
 * names a record takes `wrap`: it runs onto more lines, inside a long word
 * where it must, instead of past its card.
 *
 * **Badge:** `badge={3}` with `badgeUnit="unread"` on an icon-only ghost
 * button named "Notifications" draws the count after the icon, inside the
 * button, which widens for it, so the count never covers the glyph or
 * a neighbour. Its name is read as "Notifications, 3 unread"; past 99 it
 * draws "99+" and is read as "Notifications, 99+ unread", so the name
 * always holds the drawn count.
 *
 * **Links:** `href` renders an `<a>`; `render={<Link to="/cases" />}` hands
 * the same look, name and key to a router's link, so it navigates without
 * a page load. A blocked link (`disabled`, `loading` or `aria-disabled`) is
 * an `<a>` with no address in either case, and its press handlers do not run.
 *
 * **Accessibility:** a `<button>`, or an `<a>` with `href` or `render`;
 * `loading` sets `aria-busy` and `aria-disabled` and keeps the focus where
 * it was, its press (its click, double-click, key, pointer, mouse and touch
 * handlers, and a form's
 * submit through it) does nothing; `aria-disabled` does the same without
 * the spinner: the button looks disabled, stays in the tab order, so a
 * person can reach it and hear why it waits, and its press does nothing;
 * `disabled` is native and leaves the tab order; `shortcut` sets `aria-keyshortcuts`. On a
 * touch screen every button, a small one and a link too, has a hit area of
 * at least 44px.
 */
export function Button(props: ButtonProps | LinkProps | RenderProps) {
  const {
    variant = "primary",
    size = "md",
    iconOnly = false,
    loading = false,
    wrap = false,
    disabled = false,
    shortcut,
    badge,
    badgeUnit,
    className: extra,
    render,
    children,
    "aria-label": label,
    ...rest
  } = props;
  useShortcutKeys(Boolean(shortcut));
  const link = variant === "link";
  const keyed = shortcut ? { "data-di-shortcut": shortcut, "aria-keyshortcuts": shortcut } : {};
  const count = link ? null : drawn(badge);
  const counted = count === null ? undefined : badgeUnit ? `${count} ${badgeUnit}` : count;
  const name = label && counted ? `${label}, ${counted}` : label;
  const hint =
    shortcut && !iconOnly && !link ? (
      <span className="di-btn-kbd" aria-hidden="true">
        <Kbd tone="onControl">{shortcut.toUpperCase()}</Kbd>
      </span>
    ) : null;
  const content = (
    <>
      {loading && !link ? <span className="di-btn-spinner" aria-hidden /> : null}
      {children}
      {/* A space between the label and the count, so the text that is seen reads "Filters 1", as the name does. */}
      {count !== null ? " " : null}
      {count !== null ? (
        <span className="di-btn-badge" aria-hidden="true">
          <Badge tone="neutral">{count}</Badge>
        </span>
      ) : null}
      {counted && !label ? <span className="di-sr">, {counted}</span> : null}
      {hint}
    </>
  );

  const className = link
    ? cx("di-textlink", "di-btn-link", "di-hit", extra)
    : cx(
        "di-btn",
        `di-btn-${variant}`,
        `di-btn-${size}`,
        "di-hit",
        iconOnly && "di-btn-icon",
        wrap && "is-wrap",
        count !== null && "di-btn-counted",
        loading && "di-btn-loading",
        extra,
      );
  const own = { ...keyed, "aria-busy": loading || undefined, "aria-label": name, className };
  const refused = rest["aria-disabled"] === true || rest["aria-disabled"] === "true";
  const blocked = disabled || loading || (refused && (render !== undefined || props.href !== undefined));
  if (render !== undefined && !blocked) return renderInto(render, { ...rest, ...own, children: content });

  if (render !== undefined || props.href !== undefined) {
    const { href, role, onClick, tabIndex, ...anchor } = rest as AnchorHTMLAttributes<HTMLAnchorElement>;
    /*
     * An anchor has no `disabled`, so a blocked link drops its address, and
     * a routed one its router link, which would carry it: it cannot be
     * followed, cannot be tabbed to, and says why. Leaving the href and
     * cancelling the click would still navigate on middle-click, and on the
     * keyboard for anyone who never sees the cursor change. Its handlers go
     * with it. Marked `aria-disabled` by the caller it keeps its tab stop, as
     * a button does. Without its
     * `href` an anchor is no longer a link, so `role="link"` keeps it one
     * and `aria-disabled` is read on a link.
     */
    return (
      <a
        {...anchor}
        {...(blocked ? (unpressed as AnchorHTMLAttributes<HTMLAnchorElement>) : undefined)}
        {...own}
        href={blocked ? undefined : href}
        role={role ?? (blocked ? "link" : undefined)}
        tabIndex={tabIndex ?? (refused && !disabled && !loading ? 0 : undefined)}
        onClick={blocked ? undefined : onClick}
        aria-disabled={blocked || undefined}
      >
        {content}
      </a>
    );
  }

  const {
    type = "button",
    onClick,
    "aria-disabled": _,
    ...buttonRest
  } = rest as ButtonHTMLAttributes<HTMLButtonElement>;
  /*
   * A native `disabled` would drop the focus to the page the moment the
   * press starts the work, and takes the button out of the tab order; a busy
   * button, or one the caller marks `aria-disabled`, keeps it and swallows
   * the press instead, including the click a form's implicit submit sends it.
   */
  const held = !disabled && (loading || refused);
  return (
    <button
      {...buttonRest}
      {...(held ? unpressed : undefined)}
      {...own}
      type={type}
      disabled={disabled}
      aria-disabled={held || undefined}
      onClick={held ? (event) => event.preventDefault() : onClick}
    >
      {content}
    </button>
  );
}
