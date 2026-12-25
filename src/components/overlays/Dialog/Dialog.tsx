import {
  memo,
  useContext,
  useEffect,
  useId,
  useInsertionEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import { OctagonExclamationPoint, X } from "lucide-react";
import { PageSide, SIDE_LIST } from "../../layout/page/pageSide";
import { cx } from "../../../internal/cx";
import { pressedOf, takePress, watchPresses } from "../../../internal/lastPress";
import { focusFirstField } from "../../../internal/shortcutKeys";
import { takeSlot } from "../../../internal/slots";
import { surfaceClass } from "../../../internal/surface";
import { Eyebrow } from "../../text/Eyebrow";
import { useShortcut } from "../../../internal/useShortcut";
import { useModalDialog } from "../useModalDialog";
import { useKeyboardInset } from "../../../internal/useKeyboardInset";
import { useScrollStop } from "../../../internal/useScrollStop";
import "./Dialog.css";

export type DialogProps = {
  open: boolean;
  /** Escape, Back, the close button or the scrim asked to close; never called for a `required` dialog, nor when `open` closes it. A caller that leaves `open` true declines, and the dialog stays. */
  onClose: () => void;
  /**
   * How the dialog may be left. `dismissible` (the default): Escape, Back,
   * the close button and the scrim call `onClose`. `required`: a step the
   * page cannot go on without (a new version the page needs), left only
   * through its own action: a modal `alertdialog` with no close button and
   * `closedby="none"`, which opens again should the browser close it anyway
   * (a second Escape or Back without a press between them).
   */
  dismissal?: "dismissible" | "required";
  title: string;
  /** One line under the title: an address, what the dialog decides. */
  lede?: string;
  /** A line above the title naming the record it acts on, such as `Member · WS-01`. */
  eyebrow?: string;
  /** `danger` only when the dialog asks before something that cannot be taken back; otherwise the quiet label ink. */
  eyebrowTone?: "quiet" | "danger";
  /** `danger` when the dialog asks before something that cannot be taken back: the danger mark leads the title, and the eyebrow takes the danger ink. */
  tone?: "neutral" | "danger";
  /** The close button's accessible name. A `side` or `bottom` dialog always has one; a `center` decision may rely on its Cancel; a `required` one has none. */
  closeLabel?: string;
  /** `side` from the right edge (a record, a form); `center` a decision; `bottom` a picker on a phone. */
  placement?: "side" | "center" | "bottom";
  /** `sm` a short question; `md` a form or a record; `lg` a table or two columns; `xl` a record read beside its source. */
  size?: "sm" | "md" | "lg" | "xl";
  /**
   * Where the focus lands when it opens, unless an element is marked
   * `data-autofocus`: `field`, the first field, or the title with none;
   * `title`, the title, so a screen reader reads the dialog first and no
   * keyboard comes up. Default: `field`, but `title` for a `bottom` sheet
   * on a touch screen, where a field would raise the keyboard over its
   * choices.
   */
  initialFocus?: "field" | "title";
  /** With it the body and footer are one form: Enter in a field submits, the footer's submit button commits. */
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  /** The body, and optionally one `DialogLede` and one `DialogFooter`. */
  children: ReactNode;
};

/**
 * Work that has to be done before the page goes on, above the page.
 *
 * - `side`: a record opened from its row, a create or edit form with more
 *   fields than a section's inline form. In a `list` or `detail` `Page`
 *   wide enough for its side column an `md` side dialog docks there and the
 *   page stays usable beside it.
 * - `center`: a decision, short and final — the question before an
 *   irreversible step (use `ConfirmDialog`), the keys of a page
 *   (`ShortcutHelp`), an export to confirm.
 * - `bottom`: a picker on a phone that rises from the bottom edge.
 *
 * Not for a panel under a topbar control (`Flyout`), a receipt (`Toast`) or
 * a label (`Tooltip`).
 *
 * Anatomy: an optional `eyebrow` (the record), the `title` in the display
 * face, an optional `lede` (or `DialogLede`, where it holds an element), the close button, the body, then one
 * `DialogFooter` — Cancel, then the one action that commits. All rows sit
 * on one surface at one inset, with no rule and no band.
 *
 * Built on the native `<dialog>`: focus moves in, to the element marked
 * `data-autofocus`, else by `initialFocus` to the first field or the
 * title (never the close button), and is trapped; the
 * page behind is inert; Escape closes, and so does a press on the scrim
 * that also began there, beside a `side` or `bottom` dialog; focus returns to what opened it.
 * Docked, the page is not inert, but focus lands and returns the same way,
 * and what was pressed to open it closes it on a second press (it carries
 * `aria-expanded` meanwhile); the same control of another row shows that row's record.
 * It stays docked, or stays over the page, until it closes, whatever width
 * the page takes meanwhile, so nothing typed in it is lost: docked in a page
 * that became too narrow for a side column, it lies over the page's end edge.
 * Opened from a row of a table, it stands level with that table.
 * A `required` dialog is always modal and only its own action leaves it.
 *
 * Rendered at the end of the document's body, in the theme, density,
 * language and direction of the place it is written in, so a dialog with a form may be opened from
 * inside another form or a row that is pressed: neither its markup, its submit nor a click in it reaches them.
 * A body that scrolls and holds nothing to focus takes a tab stop itself.
 */
export function Dialog(props: DialogProps) {
  const side = useOpenedIn(useContext(PageSide), props.open);
  const placement = props.placement ?? "side";
  const required = props.dismissal === "required";
  if (side && !required && placement === "side" && (props.size ?? "md") === "md")
    return <DockedDialog {...props} side={side} />;
  return <ModalDialog {...props} />;
}

/** The side column as it was when the dialog had opened; a page settles its width before its first paint. */
function useOpenedIn(side: HTMLElement | null, open: boolean) {
  const [opened, setOpened] = useState<{ side: HTMLElement | null }>();
  if (!open && opened) setOpened(undefined);
  useEffect(() => {
    if (!open || opened) return;
    const frame = requestAnimationFrame(() => setOpened({ side }));
    return () => cancelAnimationFrame(frame);
  }, [open, opened, side]);
  return opened ? opened.side : side;
}

const ignore = () => {};

/*
 * React passes events up its own tree, through a portal: a form in a dialog would submit the form its opener stands in,
 * and a click would press the row it is written in. Pointer events go on: a menu or flyout open in the dialog closes on them.
 */
const keep = (event: SyntheticEvent) => event.stopPropagation();

/** In place of the `lede`, where it holds an element: text a person wrote in a `<span dir="auto">`. */
export function DialogLede({ children }: { children: ReactNode }) {
  return <p className="di-dialog-lede">{children}</p>;
}

/**
 * The dialog's actions, pinned to its bottom edge: Cancel, then the one that
 * commits. `note` says at the start why the action waits, such as "Choose at
 * least one permission"; where it does not fit beside them it takes the row
 * above, and the actions stay together.
 */
export function DialogFooter({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="di-dialog-footer">
      {note ? <p className="di-dialog-footer-note">{note}</p> : null}
      <div className="di-dialog-footer-actions">{children}</div>
    </div>
  );
}

type Region = { "data-theme"?: string; "data-density"?: string; lang?: string; dir?: string };

/** What a place in the page hands down to what stands in it; the document's own values reach the body anyway. */
function regionOf(at: Element | null): Region {
  const from = (name: string) => {
    const region = at?.closest(`[${name}]`);
    return region && region !== document.documentElement ? (region.getAttribute(name) ?? undefined) : undefined;
  };
  return {
    "data-theme": from("data-theme"),
    "data-density": from("data-density"),
    lang: from("lang"),
    dir: from("dir"),
  };
}

/** Holds what it shows as it was while `still`: a closing dialog leaves with the content the reader saw. */
const Kept = memo(
  function Kept({ children }: { still: boolean; children: ReactNode }) {
    return children;
  },
  (_, next) => next.still,
);

/** Whether the dialog is still to be seen: while `open`, and until the browser has faded it out. */
function useSeen(ref: { current: HTMLDialogElement | null }, open: boolean) {
  const [seen, setSeen] = useState(open);
  if (open && !seen) setSeen(true);
  // After the effect that closed it, which is what starts the transitions.
  useEffect(() => {
    if (open || !seen) return;
    let waiting = true;
    void Promise.allSettled((ref.current?.getAnimations?.() ?? []).map((animation) => animation.finished)).then(() => {
      if (waiting) setSeen(false);
    });
    return () => {
      waiting = false;
    };
  }, [ref, open, seen]);
  return seen;
}

function ModalDialog(props: DialogProps) {
  const { open: asked, placement = "side", size = "md" } = props;
  const required = props.dismissal === "required";
  const onClose = required ? ignore : props.onClose;
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Each time it is asked to open, a marker stands in the dialog's place for one commit that is never painted, and
  // reads the region there. Until then there is no dialog, so the server and the browser first render the same.
  const marker = useRef<HTMLSpanElement>(null);
  const [region, setRegion] = useState<Region>();
  const [placed, setPlaced] = useState(false);
  useLayoutEffect(() => {
    if (asked) setRegion(regionOf(marker.current));
    setPlaced(asked);
  }, [asked]);
  const open = asked && placed;

  // Counts the times the browser closed it: while `open` stays true, it opens again.
  const [closings, closed] = useReducer((n: number) => n + 1, 0);
  useEffect(watchPresses, []);
  useModalDialog(ref, open, ".di-dialog-title", props.initialFocus, closings);
  const seen = useSeen(ref, open);
  const pressOnScrim = useRef(false);
  // Sized to the part the reader sees, so an on-screen keyboard neither slides the sheet away nor covers its footer.
  useKeyboardInset();

  if (asked && !placed) return <span ref={marker} hidden />;
  if (!region) return null;
  return createPortal(
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Esc and a press on the scrim close the dialog
    <dialog
      ref={ref}
      {...region}
      className="di-dialog"
      role={required ? "alertdialog" : undefined}
      closedby={required ? "none" : undefined}
      aria-modal="true"
      inert={!open}
      data-placement={placement}
      data-size={size}
      aria-labelledby={titleId}
      onSubmit={keep}
      // React passes the cancel and close events of a dialog opened inside
      // this one (a ConfirmDialog over a record) on to this one; only its own
      // close it.
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        if (event.target !== event.currentTarget) return;
        // Closed by `open`: the caller has decided already, and a second
        // answer would overwrite the one it took.
        if (!asked) return;
        // Close watchers let only one cancel per press be refused: a second
        // Escape or Back closes the dialog all the same, so it opens again
        // unless the caller now closes it.
        onClose();
        closed();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        pressOnScrim.current = event.target === ref.current;
      }}
      onClick={(event) => {
        event.stopPropagation();
        // Text selected from a field out over the scrim ends in a click here too.
        if (placement !== "center" && pressOnScrim.current && event.target === ref.current) onClose();
      }}
    >
      {seen ? (
        <Kept still={!open}>
          <DialogFrame {...props} onClose={onClose} titleId={titleId} />
        </Kept>
      ) : null}
    </dialog>,
    document.body,
  );
}

const listOf = (el: HTMLElement) => el.closest("table, ul, ol, [role=grid], [role=list]");
const rowOf = (el: HTMLElement) => el.closest("tr, li, [role=row], [role=listitem]");

/** Whether `el` does in its row what `opener` does in another one of the same list: the same element in the same place. */
function isPeer(el: HTMLElement, opener: HTMLElement) {
  const [row, its] = [rowOf(el), rowOf(opener)];
  if (
    el.closest("thead") ||
    !row ||
    !its ||
    row === its ||
    listOf(el) !== listOf(opener) ||
    el.tagName !== opener.tagName
  )
    return false;
  if (el.hasAttribute("aria-haspopup") !== opener.hasAttribute("aria-haspopup")) return false;
  const place = (row: Element, at: HTMLElement) => Array.from(row.querySelectorAll(at.tagName)).indexOf(at);
  return place(row, el) === place(its, opener);
}

function DockedDialog(props: DialogProps & { side: HTMLElement }) {
  const { open, onClose, side } = props;
  const ref = useRef<HTMLElement>(null);
  const titleId = useId();
  const opener = useRef<HTMLElement | null>(null);
  const toggle = useRef<HTMLElement | null>(null);
  const close = useRef(onClose);
  const start = useRef(props.initialFocus);
  const shown = useRef(false);
  // Read before any other effect, before the dialog takes focus, as the modal one does.
  useInsertionEffect(() => {
    close.current = onClose;
    start.current = props.initialFocus;
    if (open && !shown.current) {
      toggle.current = takePress();
      const active = document.activeElement;
      opener.current = toggle.current ?? (active instanceof HTMLElement && active !== document.body ? active : null);
    }
    shown.current = open;
  }, [open, onClose]);

  useLayoutEffect(() => {
    if (!open) return;
    const list = toggle.current?.closest(".di-table-wrap");
    list?.setAttribute(SIDE_LIST, "");
    return () => list?.removeAttribute(SIDE_LIST);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const panel = ref.current;
    const marked = panel?.querySelector<HTMLElement>("[data-autofocus]");
    if (marked) marked.focus({ preventScroll: true });
    else if (!((start.current ?? "field") === "field" && focusFirstField(panel)))
      panel?.querySelector<HTMLElement>(".di-dialog-title")?.focus({ preventScroll: true });
    return () => {
      const target = opener.current;
      const active = document.activeElement;
      const lost = !active || active === document.body || (panel !== null && panel.contains(active));
      if (target?.isConnected && lost) target.focus({ preventScroll: true });
    };
  }, [open]);

  // The page beside stays usable, so what was pressed to open it is a toggle: a second press closes
  // instead of opening again. The same control of another row takes the toggle over, as it shows its record.
  useEffect(() => {
    if (!open) return;
    let marked: HTMLElement | null = null;
    const arm = (el: HTMLElement | null) => {
      marked?.removeAttribute("aria-expanded");
      marked = el && el.tagName !== "TR" && !el.hasAttribute("aria-expanded") ? el : null;
      marked?.setAttribute("aria-expanded", "true");
      toggle.current = el;
    };
    arm(toggle.current);
    const press = (event: MouseEvent) => {
      const el = pressedOf(event.target);
      if (!el || ref.current?.contains(el)) return;
      if (el === toggle.current) {
        event.preventDefault();
        event.stopPropagation();
        close.current();
      } else if (toggle.current && isPeer(el, toggle.current)) {
        opener.current = el;
        arm(el);
      }
    };
    document.addEventListener("click", press, true);
    return () => {
      document.removeEventListener("click", press, true);
      arm(null);
    };
  }, [open]);

  // Esc from the page beside it; inside the dialog its own handler answers first, also in a field.
  useShortcut(open ? "Escape" : false, onClose);

  if (!open) return null;
  return createPortal(
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Esc inside the docked dialog closes it
    <section
      ref={ref}
      className={cx(surfaceClass({ padded: false }), "di-dialog-docked")}
      aria-labelledby={titleId}
      onSubmit={keep}
      onClick={keep}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        onClose();
      }}
    >
      <DialogFrame {...props} titleId={titleId} />
    </section>,
    side,
  );
}

function DialogFrame({
  dismissal,
  titleId,
  title,
  lede,
  eyebrow,
  eyebrowTone = "quiet",
  tone = "neutral",
  closeLabel,
  onClose,
  onSubmit,
  children,
}: DialogProps & { titleId: string }) {
  const [footer, unfooted] = takeSlot(children, DialogFooter);
  const [slotted, body] = takeSlot(unfooted, DialogLede);
  const scroller = useRef<HTMLDivElement>(null);
  const stop = useScrollStop(scroller, Boolean(onSubmit));
  const rest = (
    <>
      <div
        ref={scroller}
        className="di-dialog-body"
        {...(stop ? { tabIndex: 0, role: "group", "aria-labelledby": titleId } : {})}
      >
        {body}
      </div>
      {footer}
    </>
  );
  return (
    <div className="di-dialog-frame">
      <header className="di-dialog-head">
        {eyebrow ? (
          <Eyebrow variant="plain" tone={tone === "danger" ? "danger" : eyebrowTone}>
            {eyebrow}
          </Eyebrow>
        ) : null}
        <div className="di-dialog-title-row">
          {tone === "danger" ? <OctagonExclamationPoint className="di-dialog-mark" aria-hidden /> : null}
          <h2 className="di-dialog-title" id={titleId} tabIndex={-1}>
            {title}
          </h2>
          {closeLabel && dismissal !== "required" ? (
            <button type="button" className="di-dialog-close di-hit" aria-label={closeLabel} onClick={onClose}>
              <X aria-hidden />
            </button>
          ) : null}
        </div>
        {slotted.length > 0 ? slotted : lede ? <DialogLede>{lede}</DialogLede> : null}
      </header>
      {onSubmit ? (
        <form className="di-dialog-form" onSubmit={onSubmit}>
          {rest}
        </form>
      ) : (
        rest
      )}
    </div>
  );
}
