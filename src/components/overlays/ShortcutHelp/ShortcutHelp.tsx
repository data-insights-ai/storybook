import { useState } from "react";
import { Button } from "../../actions/Button";
import { Dialog, DialogFooter } from "../Dialog";
import { Kbd } from "../../text/Kbd";
import { shortcutLabel, shortcutTarget } from "../../../internal/shortcutKeys";
import { useShortcut } from "../../../internal/useShortcut";
import "./ShortcutHelp.css";

type Row = { keys: string[]; what: string };

const rowControls = ".di-table-scroll tbody tr :is(a[href], button:not(:disabled))";

/** A key the product answers everywhere, such as ⌘K; several spellings are alternatives. */
export type AppShortcut = { keys: string[]; what: string };

type Labels = {
  search: string;
  create: string;
  edit: string;
  help: string;
  close: string;
  /** Up and Down between the rows of a table on the page. */
  rows?: string;
  /** Enter on a row. */
  open?: string;
};

/** The keys the page answers right now: the product's, then those whose control is on screen, then ? and Esc. */
function keysOnPage(labels: Labels, appKeys: AppShortcut[]): Row[] {
  const page: Row[] = [];
  for (const [key, what] of [
    ["/", labels.search],
    ["n", labels.create],
    ["e", labels.edit],
  ] as const) {
    const el = shortcutTarget(key);
    if (el) page.push({ keys: [key], what: shortcutLabel(el) || what });
  }
  if (labels.rows && document.querySelector(rowControls)) {
    page.push({ keys: ["↑", "↓"], what: labels.rows });
    if (labels.open) page.push({ keys: ["Enter"], what: labels.open });
  }
  return [...appKeys, ...page, { keys: ["?"], what: labels.help }, { keys: ["Esc"], what: labels.close }];
}

/**
 * `?` lists the keys the current page answers: the page keys whose
 * control is on screen right now (`/`, `n`, `e`), then `?` and Esc. Mount
 * it once in the app shell; the copy comes translated from the product.
 * `appKeys` come first: the product's own keys, such as ⌘K or j/k on a list.
 *
 * A product that opens it on a key of its own too, such as Ctrl+/ from a
 * text field, holds it with `open` and `onOpenChange`; "?" still asks to
 * open it through `onOpenChange`.
 *
 * A `Dialog placement="center"`: focus lands on its title, Escape and
 * the close button close it, and focus returns where it was.
 */
export function ShortcutHelp({
  title,
  closeLabel,
  labels,
  appKeys = [],
  open,
  onOpenChange,
}: {
  title: string;
  closeLabel: string;
  /** What each key does, in the reader's language. */
  labels: Labels;
  appKeys?: AppShortcut[];
  /** Open, for a product that opens it on a key of its own as well; without it, "?" opens it by itself. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  // The rows are read when it opens: what is on screen then.
  const [rows, setRows] = useState<Row[] | null>(null);
  const [wasOpen, setWasOpen] = useState<boolean | undefined>(undefined);
  if (open !== wasOpen) {
    setWasOpen(open);
    setRows(open ? keysOnPage(labels, appKeys) : null);
  }
  useShortcut("?", () => {
    if (onOpenChange) onOpenChange(true);
    if (open === undefined) setRows(keysOnPage(labels, appKeys));
  });
  const close = () => {
    onOpenChange?.(false);
    if (open === undefined) setRows(null);
  };
  return (
    <Dialog open={rows !== null} onClose={close} title={title} placement="center" size="sm">
      <dl className="di-shortcut-help">
        {(rows ?? []).map((r) => (
          <div key={r.keys.join(" ")} className="di-shortcut-help-row">
            <dt>
              {r.keys.map((key) => (
                <Kbd key={key}>{key.length === 1 ? key.toUpperCase() : key}</Kbd>
              ))}
            </dt>
            <dd>{r.what}</dd>
          </div>
        ))}
      </dl>
      <DialogFooter>
        <Button variant="secondary" onClick={close}>
          {closeLabel}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
