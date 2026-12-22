import {
  useCallback,
  useEffect,
  useId,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import type { useRender } from "@base-ui/react/use-render";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "../../../internal/cx";
import { inDialogOver } from "../../../internal/inDialogOver";
import { renderInto } from "../../../internal/renderInto";
import { takeSlot } from "../../../internal/slots";
import { useMedia } from "../../../internal/useMedia";
import { usePlane } from "../../../internal/usePlane";
import { Kbd } from "../../text/Kbd";
import { SealMark } from "../../status/SealValue";
import "./Menu.css";

const ITEM = '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]';

/** The enabled items of `menu` itself, not those of a submenu open inside it. */
function itemsOf(menu: HTMLElement | null): HTMLElement[] {
  return Array.from(menu?.querySelectorAll<HTMLElement>(ITEM) ?? []).filter(
    (item) => item.closest('[role="menu"]') === menu && !item.matches(":disabled, [aria-disabled=true]"),
  );
}

/**
 * The roving focus a `role="menu"` owes its user: arrows move, Home and End
 * jump the ends, a letter jumps to the next item that starts with it.
 * Returns whether the key was used; one from a submenu open inside is not this menu's.
 */
function moveFocus(event: KeyboardEvent<HTMLElement>, menu: HTMLElement | null): boolean {
  if ((event.target as Element).closest('[role="menu"]') !== menu) return false;
  const all = itemsOf(menu);
  const at = all.indexOf(document.activeElement as HTMLElement);
  const go = (item: HTMLElement | undefined) => {
    event.preventDefault();
    item?.focus();
    return true;
  };
  if (event.key === "ArrowDown") return go(all[(at + 1) % all.length]);
  if (event.key === "ArrowUp") return go(all[at < 0 ? all.length - 1 : (at - 1 + all.length) % all.length]);
  if (event.key === "Home") return go(all[0]);
  if (event.key === "End") return go(all[all.length - 1]);
  if (event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const letter = event.key.toLocaleLowerCase();
    const next = [...all.slice(at + 1), ...all.slice(0, at + 1)].find((item) =>
      (item.querySelector(".di-menu-label")?.textContent ?? item.textContent ?? "")
        .trim()
        .toLocaleLowerCase()
        .startsWith(letter),
    );
    if (next) return go(next);
  }
  return false;
}

/**
 * A row's actions, kept out of the row until asked for. Arrow keys move
 * between the items, Home and End jump the ends, a letter jumps to the
 * next item that starts with it, Escape closes and returns focus to the
 * trigger — the roving focus a `role="menu"` owes its user.
 *
 * The plane opens in the top layer beside its trigger, so no scroll frame,
 * transformed row or stacking context cuts it off or covers it. It opens
 * below, or above where only that has room; a menu that fits neither way
 * opens where there is more room and scrolls inside, and it is placed
 * again when the window, the on-screen keyboard or its own size changes.
 * `anchor` names the control the trigger sits in (a composer, a search
 * field): the plane then stands against that control, clear of all of it,
 * not against the trigger.
 *
 * Controlled by the caller, because what the menu does usually needs a
 * confirmation the menu itself cannot own.
 */
export function Menu({
  open,
  onOpenChange,
  trigger,
  label,
  align = "end",
  anchor: host,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The control that opens the menu. It gets the trigger wiring. */
  trigger: (props: {
    "aria-expanded": boolean;
    "aria-haspopup": "menu";
    "aria-controls": string;
    onClick: () => void;
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
    ref: (node: HTMLButtonElement | null) => void;
  }) => ReactNode;
  /** Names the menu, e.g. "Actions for entry 04". */
  label: string;
  /** Align the detached plane to the trigger’s start or end edge. */
  align?: "start" | "end";
  /** The host control the trigger sits in; the plane opens against it instead of the trigger. */
  anchor?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const id = useId();
  const [list, setList] = useState<HTMLDivElement | null>(null);
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null);
  const entry = useRef<"first" | "last">("first");
  const changeOpen = useRef(onOpenChange);
  useInsertionEffect(() => {
    changeOpen.current = onOpenChange;
  });
  const [triggerNode, setTriggerNode] = useState<HTMLButtonElement | null>(null);
  // In a collapsed sidebar's rail the menu opens to the right of its trigger.
  const beside = triggerNode?.closest('.di-sb[data-state="collapsed"]') != null;
  const direction = usePlane({
    open,
    trigger: triggerNode,
    anchor: host,
    plane: list,
    container: anchor,
    align,
    beside,
  });

  useEffect(() => {
    if (!open || !list) return;
    const all = itemsOf(list);
    (all.length === 0 ? list : entry.current === "last" ? all[all.length - 1] : all[0])?.focus();
    entry.current = "first";
    const outside = (event: PointerEvent) => {
      // A press in a dialog opened from the menu is that dialog's.
      if (inDialogOver(event.target, anchor)) return;
      if (event.target instanceof Node && !anchor?.contains(event.target)) changeOpen.current(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, list, anchor]);

  // Choosing an item closes the menu, and the focused item unmounts with it. Focus that falls to
  // the body goes back to the trigger; focus that already moved on (Tab, a click on another
  // control) stays where it went.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    if (document.activeElement === null || document.activeElement === document.body) triggerNode?.focus();
  }, [open, triggerNode]);

  // A press on the trigger of an open menu closes it. The press takes the focus from the menu first (or, where a
  // click does not focus a button, drops it), and that blur must not close the menu for the click to open it again.
  const pressingTrigger = useRef(false);

  const close = useCallback(() => {
    onOpenChange(false);
    triggerNode?.focus();
  }, [onOpenChange, triggerNode]);

  const overMenu = (event: FocusEvent) =>
    inDialogOver(event.target, anchor) || inDialogOver(event.relatedTarget, anchor);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (inDialogOver(event.target, anchor)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else moveFocus(event, list);
  }

  return (
    <div
      ref={setAnchor}
      className="di-menu-anchor"
      onPointerDown={(event) => {
        pressingTrigger.current = event.target instanceof Node && triggerNode?.contains(event.target) === true;
      }}
      onPointerCancel={() => {
        pressingTrigger.current = false;
      }}
      onKeyDownCapture={() => {
        pressingTrigger.current = false;
      }}
      onBlur={(event) => {
        if (pressingTrigger.current || overMenu(event)) return;
        if (open && !event.currentTarget.contains(event.relatedTarget)) onOpenChange(false);
      }}
    >
      {/* eslint-disable-next-line react-hooks/refs -- the render prop is handed event handlers; they read the refs only when they fire */}
      {trigger({
        "aria-expanded": open,
        "aria-haspopup": "menu",
        "aria-controls": id,
        onClick: () => {
          pressingTrigger.current = false;
          entry.current = "first";
          onOpenChange(!open);
        },
        onKeyDown: (event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          entry.current = event.key === "ArrowUp" ? "last" : "first";
          if (open) {
            const all = itemsOf(list);
            (entry.current === "last" ? all[all.length - 1] : all[0])?.focus();
          } else onOpenChange(true);
        },
        ref: setTriggerNode,
      })}
      {open ? (
        <div
          id={id}
          ref={setList}
          popover="manual"
          role="menu"
          tabIndex={-1}
          aria-label={label}
          className={cx("di-menu", `is-${direction}`)}
          onKeyDown={onKeyDown}
          onBlur={(event) => {
            // Shift+Tab to the trigger leaves the menu too; a press on the trigger closes it with its click.
            if (!pressingTrigger.current && !overMenu(event) && !event.currentTarget.contains(event.relatedTarget))
              onOpenChange(false);
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

type ItemCommon = {
  tone?: "neutral" | "danger";
  /** A model proposed this one, so it carries the hollow ring. */
  inferred?: boolean;
  /** Defined for one choice in a labelled mutually exclusive group. Omit for an action. */
  checked?: boolean;
  disabled?: boolean;
  /**
   * The key that does the same on the page, as `aria-keyshortcuts` spells it: `R`, `Shift+F`, `Control+Enter`.
   * The item shows it as key caps at its end, and a screen reader hears it.
   */
  shortcut?: string;
  /** How the keys read on the reader's keyboard, `+` between them ("Strg+Enter", "⌘+Enter"); `shortcut` by default. */
  shortcutLabel?: string;
  children: ReactNode;
};
type ActionItem = ItemCommon & { onSelect: () => void; href?: never; render?: never };
type LinkItem = ItemCommon & { href: string; onSelect?: () => void; render?: never };
type RoutedItem = ItemCommon & { render: useRender.RenderProp; onSelect?: () => void; href?: never };

/** The keys of an item, as caps at its end: shown, not read, since the item carries `aria-keyshortcuts`. */
function ItemKeys({ shortcut, label }: { shortcut?: string; label?: string }) {
  const keys = (label ?? shortcut)?.split("+").filter(Boolean);
  if (!keys?.length) return null;
  return (
    <span className="di-menu-keys" aria-hidden="true">
      {keys.map((key, at) => (
        <Kbd key={`${at}-${key}`} tone="onControl">
          {key}
        </Kbd>
      ))}
    </span>
  );
}

/**
 * One action in a `Menu`, chosen with a click or Enter. `tone="danger"` marks
 * a destructive one; `inferred` puts the hollow ring before an item a model
 * proposed. Give one item of a labelled group `checked` to make the group a
 * set of mutually exclusive choices; a setting that is on or off is a
 * `MenuCheckboxItem`. `shortcut` shows the key that does the same on the page.
 *
 * **Links:** `href` makes the item an `<a>`, and `render={<Link to="/de" />}`
 * hands it to a router's link, the way `Button` does, so a menu of places
 * (languages, workspaces) holds real links that open in a new tab. Space
 * follows the link as Enter does; `onSelect` still runs, to close the menu.
 */
export function MenuItem(props: ActionItem | LinkItem | RoutedItem) {
  const {
    onSelect,
    tone = "neutral",
    inferred = false,
    checked,
    disabled = false,
    shortcut,
    shortcutLabel,
    children,
    render,
    href,
  } = props;
  const own = {
    role: checked === undefined ? "menuitem" : "menuitemradio",
    "aria-checked": checked,
    "aria-keyshortcuts": shortcut,
    tabIndex: -1,
    className: cx("di-option", "di-menu-item", tone === "danger" && "is-danger"),
  };
  const chosen = { ...own, onClick: onSelect };
  const content = (
    <>
      <span className="di-option-choice">
        {checked === undefined ? null : (
          <span className="di-menu-choice-mark" aria-hidden>
            {checked ? <Check /> : null}
          </span>
        )}
        {inferred ? <SealMark state="inferred" size={6} /> : null}
        <span className="di-menu-label">{children}</span>
      </span>
      <ItemKeys shortcut={shortcut} label={shortcutLabel} />
    </>
  );
  if (render === undefined && href === undefined) {
    return (
      <button type="button" {...chosen} disabled={disabled}>
        {content}
      </button>
    );
  }
  // An anchor has no `disabled`: a disabled link item drops its address, as a blocked `Button` link does.
  if (disabled) {
    return (
      <a {...own} aria-disabled="true">
        {content}
      </a>
    );
  }
  const follow = (event: KeyboardEvent<HTMLAnchorElement>) => {
    if (event.key !== " ") return;
    event.preventDefault();
    event.currentTarget.click();
  };
  if (render !== undefined) return renderInto(render, { ...chosen, onKeyDown: follow, children: content });
  return (
    <a {...chosen} href={href} onKeyDown={follow}>
      {content}
    </a>
  );
}

/**
 * A setting that is on or off, in a `Menu`: a `menuitemcheckbox` that a
 * click, Enter or Space turns on or off. The menu stays open, so a person
 * can set several and see each take; Escape or a press outside closes it.
 */
export function MenuCheckboxItem({
  checked,
  onCheckedChange,
  disabled = false,
  shortcut,
  shortcutLabel,
  children,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  /** As on `MenuItem`. */
  shortcut?: string;
  shortcutLabel?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={checked}
      aria-keyshortcuts={shortcut}
      tabIndex={-1}
      disabled={disabled}
      className="di-option di-menu-item"
      onClick={() => onCheckedChange(!checked)}
    >
      <span className="di-option-choice">
        <span className={cx("di-menu-choice-mark", "is-box", checked && "is-on")} aria-hidden>
          {checked ? <Check /> : null}
        </span>
        <span className="di-menu-label">{children}</span>
      </span>
      <ItemKeys shortcut={shortcut} label={shortcutLabel} />
    </button>
  );
}

/** Where a submenu drills in instead of opening beside its item: a phone's width or a finger. */
const drillQuery = "(max-width: 720px), (pointer: coarse)";

const isRtl = (el: Element) => getComputedStyle(el).direction === "rtl";

/** The menu a submenu stands in: a `Menu`'s plane, a submenu's, or the `role="menu"` of an action sheet. */
function menuAround(box: HTMLElement | null): HTMLElement | null {
  return box?.parentElement?.closest<HTMLElement>('[role="menu"]') ?? null;
}

/** Focuses a submenu's first enabled item; with none, its back row where it drilled in, else the submenu itself. */
function enter(plane: HTMLElement, drilled: boolean) {
  const all = itemsOf(plane);
  (drilled ? (all[1] ?? all[0]) : (all[0] ?? plane))?.focus({ preventScroll: drilled });
}

/** The muted words after a submenu's label: its current choice, as text or a component ("1 hour", a `StatusPill`). */
export function MenuSubmenuDetail({ children }: { children: ReactNode }) {
  return <span className="di-menu-detail">{children}</span>;
}

/**
 * An item that opens a submenu: "Remind" with its times, "Move to" with its
 * places. ArrowRight, Enter, Space or a press open it with the focus on its
 * first item; ArrowLeft or Escape close it and return the focus to the item
 * (right to left, the two arrows change places).
 *
 * At a desk the submenu opens in the top layer after the item, or before it
 * where there is no room, and fits the window as a `Menu` does. On a phone or
 * a touch screen it drills in, as a phone's own menus do: the menu around it
 * (a `Menu`, or the `role="menu"` of an action sheet) shows the submenu's
 * items in its place, under a back row with the item's label, easing from
 * its height to the submenu's; the back row, ArrowLeft or Escape return to the item.
 *
 * Its items are `MenuItem`s, `MenuCheckboxItem`s or `MenuGroup`s; a
 * `MenuSubmenuDetail` among them is the current choice after the label.
 */
export function MenuSubmenu({
  label,
  backLabel = "Back",
  disabled = false,
  children,
}: {
  /** The item's words and the submenu's accessible name. */
  label: string;
  /** Read before the label on the back row of a submenu that drilled in: "Back, Remind". */
  backLabel?: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [item, setItem] = useState<HTMLButtonElement | null>(null);
  const [plane, setPlane] = useState<HTMLDivElement | null>(null);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const drill = useMedia(drillQuery);
  // The height of the menu around before a drill, which it eases from.
  const heightBefore = useRef(0);
  usePlane({ open: open && !drill, trigger: item, plane, container: box, align: "start", beside: true });
  // The detail is written as a child for the caller, but stands in the item, not in the submenu.
  const [detail, items] = takeSlot(children, MenuSubmenuDetail);

  useLayoutEffect(() => {
    if (!open || !plane) return;
    if (!drill) {
      enter(plane, false);
      return;
    }
    // Drilled in: the menu around shows this submenu alone, from its top, and eases from its height to the submenu's.
    const menu = menuAround(box);
    if (!menu) return;
    menu.style.setProperty("min-height", `${heightBefore.current}px`);
    menu.setAttribute("data-drilled", "");
    menu.scrollTop = 0;
    plane.scrollIntoView({ block: "nearest" });
    enter(plane, true);
    const frame = requestAnimationFrame(() => menu.style.setProperty("min-height", "0px"));
    return () => {
      cancelAnimationFrame(frame);
      menu.removeAttribute("data-drilled");
      menu.style.removeProperty("min-height");
    };
  }, [open, plane, drill, box]);

  const openSubmenu = () => {
    heightBefore.current = menuAround(box)?.offsetHeight ?? 0;
    setOpen(true);
  };

  const back = () => {
    flushSync(() => setOpen(false));
    item?.focus();
  };

  return (
    <div
      ref={setBox}
      className={cx("di-menu-sub", open && drill && "is-drilled")}
      onBlur={(event) => {
        if (inDialogOver(event.target, item) || inDialogOver(event.relatedTarget, item)) return;
        if (open && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={setItem}
        type="button"
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        tabIndex={-1}
        disabled={disabled}
        className="di-option di-menu-item"
        onClick={() => (open ? setOpen(false) : openSubmenu())}
        onKeyDown={(event) => {
          if (
            event.key !== (isRtl(event.currentTarget) ? "ArrowLeft" : "ArrowRight") &&
            event.key !== "Enter" &&
            event.key !== " "
          )
            return;
          event.preventDefault();
          event.stopPropagation();
          if (open && plane) enter(plane, drill);
          else openSubmenu();
        }}
      >
        <span className="di-menu-label">{label}</span>
        {detail}
        <ChevronRight className="di-menu-sub-arrow" aria-hidden />
      </button>
      {open ? (
        <div
          id={id}
          ref={setPlane}
          popover={drill ? undefined : "manual"}
          role="menu"
          tabIndex={-1}
          aria-label={label}
          className={drill ? "di-menu-drill" : "di-menu is-right"}
          onKeyDown={(event) => {
            if (event.key === "Escape" || event.key === (isRtl(event.currentTarget) ? "ArrowRight" : "ArrowLeft")) {
              event.preventDefault();
              event.stopPropagation();
              back();
            } else if (moveFocus(event, plane)) event.stopPropagation();
          }}
        >
          {drill ? (
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="di-option di-menu-item di-menu-back"
              onClick={back}
            >
              <ChevronLeft aria-hidden />
              <span className="di-sr">{backLabel}, </span>
              <span className="di-menu-label">{label}</span>
            </button>
          ) : null}
          {items}
        </div>
      ) : null}
    </div>
  );
}

/** A labelled set of related actions or mutually exclusive choices. */
export function MenuGroup({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className="di-menu-group-label">
        {label}
      </p>
      {children}
    </div>
  );
}

/**
 * A rule between groups of items in a `Menu`, announced as a separator.
 */
export function MenuDivider() {
  return <div className="di-menu-divider" role="separator" />;
}
