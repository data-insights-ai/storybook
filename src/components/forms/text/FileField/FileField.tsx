import { FileText, Upload, X } from "lucide-react";
import { type DragEvent, useEffect, useId, useRef, useState } from "react";
import { cx } from "../../../../internal/cx";
import { Button } from "../../../actions/Button";
import { FieldHint, type HintTone } from "../../field/FieldHint";
import type { LabelTrack } from "../../field/Field";
import { FieldLabel } from "../../field/FieldLabel";
import { Icon } from "../../../text/Icon";
import "../../field/Field/Field.css";
import "./FileField.css";

/**
 * A field that takes one file: label above, a dashed drop area, one line
 * under it. A file dropped on the row of a chosen one replaces it. The area holds two things that stand alone: a line saying a
 * file can be dropped there, and a button that opens the picker, which is
 * also the way in from the keyboard. The native input stays hidden, also
 * from assistive technology. A chosen file shows as a row with its name,
 * size and a remove button. Focus that was in the field follows the swap:
 * to the remove button once a file is chosen, back to the choose button
 * once it is removed.
 *
 * `accept` and `maxBytes` are checked on the way in: a file that fails is
 * not passed on, and the line under the field says why. The value is
 * controlled: pass `file` and update it from `onFileChange`, which also
 * receives `undefined` when the file is removed. Every string is a prop.
 */
export function FileField({
  id,
  label,
  file,
  onFileChange,
  accept,
  maxBytes,
  dropLabel,
  chooseLabel,
  emptyLabel,
  clearLabel,
  wrongTypeLabel,
  tooLargeLabel,
  formatSize = defaultSize,
  hint = "",
  hintTone = "neutral",
  labelTrack = "record",
  disabled = false,
  required = false,
  className,
}: {
  id: string;
  label: string;
  file: File | undefined;
  onFileChange: (file: File | undefined) => void;
  /**
   * Same as the input's `accept`: extensions or media types. Also checked for a dropped file. Give the extensions
   * too: a system may name a file's type differently, or not at all.
   */
  accept?: string;
  /** The largest file taken, in bytes. */
  maxBytes?: number;
  /** The line in the drop area, a sentence of its own, such as "Drop a file here". */
  dropLabel: string;
  /** The button that opens the picker, a button label such as "Choose file". */
  chooseLabel: string;
  /** What a screen reader hears after the button while no file is chosen. */
  emptyLabel: string;
  /** The remove button's name; the file's name follows it. */
  clearLabel: string;
  /** The line under the field for a file `accept` refuses. */
  wrongTypeLabel: string;
  /** The line under the field for a file over `maxBytes`. */
  tooLargeLabel: string;
  /** A size as people read it; the default writes kB and MB in the browser's language. */
  formatSize?: (bytes: number) => string;
  /** The line under the field. Empty means none. */
  hint?: string;
  /** What that line is. `error` also marks the control invalid. */
  hintTone?: HintTone;
  labelTrack?: LabelTrack;
  disabled?: boolean;
  /** Marks the label and blocks a native submit. The button cannot announce it, so say it in the `hint`. */
  required?: boolean;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [refused, setRefused] = useState("");
  // A refusal is about the file and the line it stood beside; it leaves with them.
  const [beside, setBeside] = useState({ file, hint });
  if (file !== beside.file || hint !== beside.hint) {
    setBeside({ file, hint });
    setRefused("");
  }
  const labelId = useId();
  const chooseId = useId();
  const dropId = useId();
  const statusId = useId();
  const field = useRef<HTMLDivElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const clearButton = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const line = refused || hint;
  const tone: HintTone = refused ? "error" : hintTone;
  const invalid = line !== "" && tone === "error";
  const describedBy = line === "" ? undefined : `${id}-hint`;

  const choose = (next: File | undefined) => {
    if (input.current) {
      input.current.value = "";
    }
    if (next && !accepts(accept, next)) {
      setRefused(wrongTypeLabel);
      return;
    }
    if (next && maxBytes !== undefined && next.size > maxBytes) {
      setRefused(tooLargeLabel);
      return;
    }
    setRefused("");
    refocus.current = true;
    onFileChange(next);
  };

  // The button that had focus is unmounted with the swap; its counterpart takes it, a frame
  // later, after the browser has handed focus back from the file picker. Focus is taken only
  // from this field, or from nowhere.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    const frame = requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active && active !== document.body && !field.current?.contains(active)) return;
      (file ? clearButton : chooseButton).current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [file]);

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (!disabled && dropped) choose(dropped);
  };
  // The empty area and the row of a chosen file take a drop alike; unhandled, the browser would open the file.
  const zone = {
    role: "group",
    "aria-labelledby": labelId,
    "data-invalid": invalid || undefined,
    onDragOver: (event: DragEvent) => {
      event.preventDefault();
      setDragging(!disabled);
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
    },
    onDrop: drop,
  };
  const hintLine = (
    <FieldHint id={`${id}-hint`} tone={tone}>
      {line}
    </FieldHint>
  );

  return (
    <div ref={field} className={cx("di-field", className)}>
      <FieldLabel id={labelId} htmlFor={id} label={label} labelTrack={labelTrack} required={required} />
      <input
        ref={input}
        id={id}
        className="di-sr"
        type="file"
        tabIndex={-1}
        aria-hidden
        accept={accept}
        disabled={disabled}
        required={required && !file}
        onChange={(event) => choose(event.target.files?.[0])}
      />
      {file ? (
        <div {...zone} className={cx("di-file-row", dragging && "is-dragging", disabled && "is-disabled")}>
          <Icon size={16}>
            <FileText />
          </Icon>
          <span className="di-file-name">{file.name}</span>
          <span className="di-file-size">{formatSize(file.size)}</span>
          {!disabled && (
            <Button
              ref={clearButton}
              type="button"
              variant="ghost"
              size="sm"
              iconOnly
              aria-label={`${clearLabel}: ${file.name}`}
              aria-describedby={describedBy}
              onClick={() => choose(undefined)}
            >
              <Icon size={16}>
                <X />
              </Icon>
            </Button>
          )}
        </div>
      ) : (
        <div
          {...zone}
          aria-describedby={dropId}
          className={cx("di-file-drop", dragging && "is-dragging", disabled && "is-disabled")}
        >
          <Icon size={24}>
            <Upload />
          </Icon>
          <span id={dropId} className="di-file-drop-text">
            {dropLabel}
          </span>
          <Button
            ref={chooseButton}
            id={chooseId}
            type="button"
            variant="secondary"
            size="sm"
            disabled={disabled}
            aria-labelledby={`${chooseId} ${labelId}`}
            aria-describedby={describedBy ? `${statusId} ${describedBy}` : statusId}
            onClick={() => input.current?.click()}
          >
            {chooseLabel}
          </Button>
          <span id={statusId} className="di-sr">
            {emptyLabel}
          </span>
        </div>
      )}
      {refused ? <div role="alert">{hintLine}</div> : hintLine}
    </div>
  );
}

/* The input's accept list, checked again for a file that was dropped or chosen anyway. */
function accepts(accept: string | undefined, file: File): boolean {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean)
    .some((a) =>
      a === "*/*"
        ? true
        : a.startsWith(".")
          ? name.endsWith(a)
          : a.endsWith("/*")
            ? type.startsWith(a.slice(0, -1))
            : type === a,
    );
}

function defaultSize(bytes: number): string {
  const [value, unit] =
    bytes < 1000 ? [bytes, "byte"] : bytes < 1_000_000 ? [bytes / 1000, "kilobyte"] : [bytes / 1_000_000, "megabyte"];
  return new Intl.NumberFormat(undefined, {
    style: "unit",
    unit,
    unitDisplay: "short",
    maximumFractionDigits: 1,
  }).format(value);
}
