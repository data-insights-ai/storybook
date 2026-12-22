import type { useRender } from "@base-ui/react/use-render";
import { X } from "lucide-react";
import { useEffect, useRef, type MouseEventHandler, type ReactNode } from "react";
import { editable } from "../../../internal/useShortcut";
import { useMedia } from "../../../internal/useMedia";
import { Tooltip } from "../../overlays/Tooltip";
import { Button } from "../Button";

/** The controls a `Toolbar` pushes to its far end, wherever they are written. */
export function ToolbarEnd({ children }: { children: ReactNode }) {
  return <div className="di-toolbar-end">{children}</div>;
}

type ToolbarActionCommon = {
  /** The icon that stands for the action when the label folds away. */
  icon: ReactNode;
  /** The action in a word or three: "Export CSV". */
  label: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  disabled?: boolean;
  loading?: boolean;
  /** The page key that presses it, `n` for the list's create action; as on `Button`, the page answers `n`, `e` and `/` only. */
  shortcut?: string;
  /** More than the label says, on hover: why it is blocked. */
  title?: string;
};

/**
 * As on `Button`: no `href` is a `<button>` that acts, an `href` an `<a>`
 * that navigates, and a router's link goes in `render`.
 */
type ToolbarActionProps = ToolbarActionCommon &
  (
    | { onClick?: MouseEventHandler<HTMLButtonElement>; href?: never; render?: never }
    | { href: string; onClick?: never; render?: never }
    | { render: useRender.RenderProp; onClick?: never; href?: never }
  );

/**
 * An action in `ToolbarEnd` or `FilterBarEnd` with a compact form: an icon
 * and a label on a wide screen; on a phone the icon alone, named by the label
 * for a screen reader and in a tooltip for the eye, so it fits beside the
 * search and the filter bar stays one row. A create action that opens a page is the same action as one
 * that opens a sheet: `href` or `render` makes it a link.
 */
export function ToolbarAction({ icon, label, variant = "secondary", size = "md", ...rest }: ToolbarActionProps) {
  const phone = useMedia("(max-width: 600px)");
  const { href, render, onClick, ...common } = rest;
  const target = href !== undefined ? { href } : render !== undefined ? { render } : { onClick };
  const props = { variant, size, ...common, ...target };
  return phone ? (
    <Tooltip label={label}>
      <Button {...props} iconOnly aria-label={label}>
        {icon}
      </Button>
    </Tooltip>
  ) : (
    <Button {...props}>
      {icon}
      {label}
    </Button>
  );
}

/** One muted line under the row: what this tab or list holds. */
export function ToolbarNote({ children }: { children: ReactNode }) {
  return <p className="di-toolbar-note">{children}</p>;
}

/** What the bar is about, announced when it changes: "2 selected", "2 unsaved changes in the alert template". */
export function ToolbarStatus({ children }: { children: ReactNode }) {
  return (
    <span className="di-toolbar-status" aria-live="polite">
      {children}
    </span>
  );
}

/** What lies over the page or beside it and takes Escape first. */
const layers = 'dialog[open], [aria-modal="true"]:not(dialog), .di-dialog-docked, .di-flyout, .di-menu';

/**
 * The ways out of a selection, after `ToolbarStatus`: select every row the
 * filter matches, and clear. Escape clears too, unless a field has focus or
 * a dialog (docked or not), a menu or a flyout is open. On a phone, Clear is an icon
 * named by `clearLabel` right after the count it clears, so the two stay on
 * the first row whatever wraps after them.
 */
export function ToolbarSelection({
  clearLabel,
  onClear,
  selectAllLabel = "",
  onSelectAll,
}: {
  clearLabel: string;
  onClear: () => void;
  /** "Select all 140 matching"; empty, or no `onSelectAll`, means no such button. */
  selectAllLabel?: string;
  onSelectAll?: () => void;
}) {
  const phone = useMedia("(max-width: 600px)");
  const clear = useRef(onClear);
  useEffect(() => {
    clear.current = onClear;
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || editable(event.target)) return;
      if (document.querySelector(layers)) return;
      event.preventDefault();
      clear.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const selectAll =
    selectAllLabel !== "" && onSelectAll ? (
      <Button variant="ghost" onClick={onSelectAll}>
        {selectAllLabel}
      </Button>
    ) : null;
  return phone ? (
    <>
      <Tooltip label={clearLabel}>
        <Button variant="ghost" iconOnly aria-label={clearLabel} onClick={onClear}>
          <X aria-hidden />
        </Button>
      </Tooltip>
      {selectAll}
    </>
  ) : (
    <>
      {selectAll}
      <Button variant="ghost" onClick={onClear}>
        {clearLabel}
      </Button>
    </>
  );
}
