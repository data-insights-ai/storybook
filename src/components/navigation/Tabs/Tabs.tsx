import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../../internal/cx";
import { useActiveInView } from "../../../internal/useActiveInView";
import { useScrollEdges } from "../../../internal/useScrollEdges";
import { TabCount } from "../tabStrip";

/**
 * Switches between views of one record on the same page: its fields, its
 * sources, its log.
 *
 * - **Use it** when the views belong to one thing and do not need their own
 *   address.
 * - **Not** for places with a URL (`TabNav`), for moving between records or
 *   sections of the app (`Sidebar`), for changing how the same content is
 *   shown (`ChoiceGroup appearance="segments"`), or for steps of a process
 *   (`Steps`).
 *
 * Anatomy: a strip of tabs, each a label and an optional count (`badge`,
 * drawn as a quiet `Badge`), over the `TabPanel` of the selected one.
 * The selected tab carries the ink mark on the strip's baseline. A strip
 * wider than its frame scrolls sideways and keeps the selected tab in view.
 *
 * States: a disabled tab stays in the strip and is skipped by the keyboard.
 * Content: one or two words per label in sentence case; a count only when
 * it changes what the reader picks.
 *
 * Accessibility: a `tablist` with one tab stop; the arrows, Home and End
 * move the selection (with a modifier they stay the browser's, such as Back), and each `TabPanel` is labelled by its tab. On a
 * touch screen each tab is 44px tall.
 */
export function Tabs({
  label,
  value,
  onChange,
  items,
  className,
  idPrefix,
}: {
  /** Names the strip, e.g. "Entry views". */
  label: string;
  value: string;
  onChange: (value: string) => void;
  items: { value: string; label: string; badge?: string; disabled?: boolean }[];
  className?: string;
  /** Share a unique prefix with this strip’s TabPanel when a page has multiple strips. */
  idPrefix?: string;
}) {
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const strip = useRef<HTMLDivElement>(null);
  useActiveInView(strip);
  const [, edges] = useScrollEdges(strip);
  const usable = items.filter((item) => !item.disabled);
  const tabStop = usable.some((item) => item.value === value) ? value : usable[0]?.value;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (usable.length === 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    const focused = usable.findIndex((item) => buttons.current.get(item.value) === document.activeElement);
    const at = focused < 0 ? usable.findIndex((item) => item.value === value) : focused;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    let next = -1;
    if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) next = (at + 1) % usable.length;
    else if (event.key === (rtl ? "ArrowRight" : "ArrowLeft"))
      next = at < 0 ? usable.length - 1 : (at - 1 + usable.length) % usable.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = usable.length - 1;
    if (next === -1) return;
    event.preventDefault();
    const target = usable[next];
    onChange(target.value);
    buttons.current.get(target.value)?.focus();
  }

  return (
    // eslint-disable-next-line jsx-a11y/interactive-supports-focus -- focus roves over the tabs inside; the list itself is not a stop (APG tabs pattern)
    <div
      ref={strip}
      role="tablist"
      aria-label={label}
      className={cx("di-tabs", edges.start && "is-more-start", edges.end && "is-more-end", className)}
      onKeyDown={onKeyDown}
    >
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            data-tab={item.value}
            ref={(node) => {
              if (node) buttons.current.set(item.value, node);
              else buttons.current.delete(item.value);
            }}
            id={tabId("tab", item.value, idPrefix)}
            aria-selected={selected}
            aria-controls={tabId("panel", item.value, idPrefix)}
            tabIndex={item.value === tabStop ? 0 : -1}
            disabled={item.disabled}
            className={cx("di-tab", selected && "is-active")}
            onClick={() => onChange(item.value)}
          >
            {item.label}
            {item.badge === undefined ? null : <TabCount>{item.badge}</TabCount>}
          </button>
        );
      })}
    </div>
  );
}

/** Values are encoded without selector interpolation, including unmatched UTF-16 surrogates. */
function tabId(kind: "tab" | "panel", value: string, prefix?: string) {
  const encode = (part: string) =>
    part.replace(/[^A-Za-z0-9_-]/g, (char) => `%${char.charCodeAt(0).toString(16).padStart(4, "0")}`);
  return `${prefix === undefined ? "" : `${encode(prefix)}:`}${kind}-${encode(value)}`;
}

/**
 * The content of one tab in `Tabs`, shown while its tab is selected. `value`
 * matches its tab, and `idPrefix` matches the `Tabs` it belongs to when a page
 * holds more than one.
 *
 * `gap` is the space under the strip: 16 by default, 8 or 4 where the strip
 * and what it filters read as one block (a list under its filter tabs).
 * `fill` is for a frame of a fixed height (a picker in a `Flyout`, a sheet,
 * the last block of a `fill` page): the strip keeps its line, the panel
 * takes the rest, and its child fills the panel, so every tab is one height
 * and the frame does not jump as one switches. That child scrolls itself.
 */
export function TabPanel({
  value,
  idPrefix,
  gap = 16,
  fill = false,
  children,
}: {
  value: string;
  idPrefix?: string;
  /** The space between the strip and the panel. */
  gap?: 4 | 8 | 16;
  /** Fills the height its frame leaves under the strip; its child fills the panel. */
  fill?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      role="tabpanel"
      id={tabId("panel", value, idPrefix)}
      aria-labelledby={tabId("tab", value, idPrefix)}
      tabIndex={0}
      className={cx("di-tabpanel", gap !== 16 && `is-gap-${gap}`, fill && "is-fill")}
    >
      {children}
    </div>
  );
}
