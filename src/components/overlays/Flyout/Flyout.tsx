import {
  createContext,
  useContext,
  useEffect,
  useInsertionEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { useRender } from "@base-ui/react/use-render";
import { cx } from "../../../internal/cx";
import { usePlane } from "../../../internal/usePlane";
import { focusFirstField } from "../../../internal/shortcutKeys";
import { takeSlot } from "../../../internal/slots";
import "./Flyout.css";

/**
 * A panel that drops from a control in the topbar: the latest
 * notifications under their bell, the recent items under a history button.
 * Use a `Dialog` for work the page has to wait for, a `Menu` for actions on
 * a row, and a `Tooltip` to name a control.
 *
 * Anatomy: the title (the panel's name, in the display face), the body —
 * usually `FlyoutItems` — and an optional `FlyoutFooter` with the link to
 * the full page. All of it sits at one inset, with no band and no rule.
 *
 * The panel opens in the top layer under its trigger, its end at the
 * trigger's end, so no scroll frame, transformed row or stacking context
 * cuts it off or covers it; above the trigger where only that has room,
 * limited to the window and scrolling inside where neither has. `size="md"`
 * is the panel of a list (440px); `size="sm"` is as wide as its content, up
 * to that, for a small card such as a person's profile. `anchor` names the
 * control the trigger sits in (a composer, a search field): the panel then
 * stands against that control, clear of all of it, not against the trigger.
 * `align` lines the panel up with the start or the end (the default) of
 * the trigger, or of the anchor where one is given, as on `Menu`.
 *
 * Not modal: the page stays usable. The panel is a labelled `dialog`
 * region. When it opens, the focus goes to what its content focused itself
 * (`autoFocus`), else to the element marked `data-autofocus`, else to the
 * first field, else to the panel; a new `onOpenChange` while it is open
 * moves nothing. Escape and a press outside close it, and Escape returns
 * focus to the trigger, as does an entry that closes the panel; a press in a menu or dialog opened from the panel
 * does not close it. That Escape closes only the
 * panel, not also a layer below it such as the sidebar's drawer; a menu,
 * list or dialog open in or over the panel closes on its own Escape first.
 */
export function Flyout({
  id,
  title,
  open,
  onOpenChange,
  size = "md",
  align = "end",
  anchor,
  children,
}: {
  /** The panel's id, for the trigger's `aria-controls`. */
  id: string;
  /** The panel's heading and accessible name. */
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `md`: the panel of a list, 440px; `sm`: as wide as its content, up to that. */
  size?: "sm" | "md";
  /** Line the panel up with the start or the end edge of its trigger, or of its anchor. */
  align?: "start" | "end";
  /** The host control the trigger sits in; the panel opens against it instead of the trigger. */
  anchor?: RefObject<HTMLElement | null>;
  /** `FlyoutTrigger`, the body (usually `FlyoutItems`), and optionally one `FlyoutFooter`. */
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [anchorNode, setAnchorNode] = useState<HTMLDivElement | null>(null);
  const [panelNode, setPanelNode] = useState<HTMLElement | null>(null);
  const triggerNode = anchorNode?.querySelector<HTMLElement>(".di-flyout-trigger") ?? null;
  usePlane({
    open,
    trigger: triggerNode,
    anchor,
    plane: panelNode,
    container: anchorNode,
    align,
    beside: false,
  });
  const [trigger, withoutTrigger] = takeSlot(children, FlyoutTrigger);
  const [footer, body] = takeSlot(withoutTrigger, FlyoutFooter);

  // The latest callback, so a new one from the caller neither moves the focus nor re-arms the listeners.
  const change = useRef(onOpenChange);
  useInsertionEffect(() => {
    change.current = onOpenChange;
  });

  // Once per opening, after the content's own effects: what took the focus there (`autoFocus`, an effect) keeps
  // it; else the element marked `data-autofocus`, the first field, or the panel itself.
  useEffect(() => {
    const at = panel.current;
    if (!open || !at || at.contains(document.activeElement)) return;
    const marked = at.querySelector<HTMLElement>("[data-autofocus]");
    if (marked) marked.focus({ preventScroll: true });
    else if (!focusFirstField(at)) at.focus({ preventScroll: true });
  }, [open]);

  // Closed by an entry in it, the panel takes the focused control away with it: the focus goes back to the trigger.
  const wasOpen = useRef(false);
  useEffect(() => {
    const lost = document.activeElement === null || document.activeElement === document.body;
    if (wasOpen.current && !open && lost) focusTrigger(box.current);
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // A press in a menu or dialog opened from the panel is that layer's, as its Escape is.
    const press = (event: PointerEvent) => {
      if (box.current?.contains(event.target as Node) || inLayer(event.target, panel.current)) return;
      change.current(false);
    };
    // The Escape that closes the panel is used up: it is prevented, and taken
    // in the capture phase, before a layer below it (the drawer of a phone's
    // sidebar, a docked dialog) hears it on the document or the window. An
    // Escape meant for a layer open in or over the panel is that layer's.
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (inLayer(event.target, panel.current)) return;
      event.preventDefault();
      change.current(false);
      focusTrigger(box.current);
    };
    document.addEventListener("pointerdown", press);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("keydown", key, true);
    };
  }, [open]);

  const titleId = `${id}-title`;
  return (
    <div
      ref={(node) => {
        box.current = node;
        setAnchorNode(node);
      }}
      className="di-flyout-anchor"
    >
      {trigger}
      {open ? (
        <section
          ref={(node) => {
            panel.current = node;
            setPanelNode(node);
          }}
          id={id}
          popover="manual"
          className={cx("di-flyout", `is-${size}`)}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
        >
          <h2 className="di-flyout-title" id={titleId}>
            {title}
          </h2>
          <div className="di-flyout-body">{body}</div>
          {footer}
        </section>
      ) : null}
    </div>
  );
}

const focusTrigger = (box: HTMLElement | null) =>
  box?.querySelector<HTMLElement>(".di-flyout-trigger button, .di-flyout-trigger a")?.focus();

/** A menu, list, popup or dialog other than the panel and the one it stands in holds the target,
 * or the target is a control in the panel whose popup is open. */
function inLayer(target: EventTarget | null, panel: HTMLElement | null) {
  if (!(target instanceof Element)) return false;
  const layer = target.closest('[role="menu"], [role="listbox"], [role="dialog"], [role="alertdialog"], dialog');
  if (layer !== null && !layer.contains(panel)) return true;
  return panel !== null && panel.contains(target) && target.getAttribute("aria-expanded") === "true";
}

/** The control that opens the panel; it keeps its own `onClick`. */
export function FlyoutTrigger({ children }: { children: ReactNode }) {
  return <div className="di-flyout-trigger">{children}</div>;
}

/** The panel's last row: a link to the full page, then one quiet action such as "Mark all read". */
export function FlyoutFooter({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("di-flyout-footer", className)}>{children}</div>;
}

const Unread = createContext("");

/**
 * The entries of the panel, newest first, as `FlyoutItem`s. `unreadLabel`
 * is the word a screen reader hears for an unread entry's dot.
 */
export function FlyoutItems({
  label,
  unreadLabel,
  children,
}: {
  /** The list's accessible name, such as "Latest notifications". */
  label: string;
  /** Read after an unread entry's title, such as "unread". */
  unreadLabel: string;
  children: ReactNode;
}) {
  return (
    <Unread.Provider value={unreadLabel}>
      <ul className="di-flyout-items" aria-label={label}>
        {children}
      </ul>
    </Unread.Provider>
  );
}

/**
 * One entry: what happened, and when. An unread entry carries a dot in the
 * left column and a semibold title; a read one is regular. The time sits
 * in its own column at the right, so the times line up. With `href` the
 * entry is a link to its record, with `render` a router's link to it
 * (`<Link to="/cases/0148" />`), with `onSelect` a button.
 */
export function FlyoutItem({
  title,
  detail,
  time,
  unread = false,
  href,
  render,
  onSelect,
}: {
  title: string;
  /** Where or by whom, under the title: "Production · Alex Admin". */
  detail?: string;
  /** When it happened, as the reader reads it: "09:12", "Yesterday". */
  time: string;
  unread?: boolean;
  href?: string;
  /** A router's link element; it renders the `<a>` and receives the entry's look and content. */
  render?: useRender.RenderProp;
  onSelect?: () => void;
}) {
  const unreadLabel = useContext(Unread);
  const content = (
    <>
      <span className="di-flyout-item-mark" aria-hidden>
        {unread ? <span className="di-flyout-item-dot" /> : null}
      </span>
      <span className="di-flyout-item-title">
        {title}
        {unread && unreadLabel ? <span className="di-sr">, {unreadLabel}</span> : null}
      </span>
      <span className="di-flyout-item-time">{time}</span>
      {detail ? <span className="di-flyout-item-detail">{detail}</span> : null}
    </>
  );
  const className = cx("di-flyout-item", "di-row", unread && "is-unread");
  const routed = useRender({ render: render ?? <span />, props: { className, children: content } });
  return (
    <li>
      {render !== undefined ? (
        routed
      ) : href !== undefined ? (
        <a className={className} href={href}>
          {content}
        </a>
      ) : (
        <button type="button" className={className} onClick={onSelect}>
          {content}
        </button>
      )}
    </li>
  );
}
