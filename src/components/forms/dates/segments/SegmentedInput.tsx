import {
  useEffect,
  useId,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { flushSync } from "react-dom";
import { type FieldKind, type SegmentType, segmentLayout } from "./segmentLayout";
import {
  type SegmentValues,
  digitsOf,
  eraseDigit,
  limitsOf,
  shownOf,
  startOf,
  step,
  textOf,
  typeDigit,
  valuesOf,
  withDayInMonth,
  withShown,
  without,
} from "./segmentModel";
import { emptySegmentLabels } from "./emptySegmentLabels";
import { useFieldsetDisabled } from "../../../../internal/useFieldsetDisabled";

const pageSteps: Record<SegmentType, number> = { year: 5, month: 2, day: 7, hour: 2, minute: 15, dayPeriod: 1 };

/**
 * A day or a time typed in segments, each a spinbutton in the order the
 * `locale` writes them: digits type and move on when a segment is full or a
 * separator follows them, arrows step and wrap, Backspace takes digits off,
 * Left and Right move between segments, Enter submits the form. The value is
 * an ISO day or `HH:MM`, or empty while a segment is or the month does not
 * have the typed day; that day becomes the month's last one when the last
 * segment is full or the field is left. A hidden input carries the value to a
 * native form. A click on the label focuses the first segment.
 */
export function SegmentedInput({
  kind,
  locale,
  value,
  onChange,
  labelledBy,
  describedBy,
  id,
  name,
  group = false,
  invalid = false,
  disabled: switchedOff = false,
  readOnly = false,
  required = false,
  emptyLabel = emptySegmentLabels.en,
  className,
}: {
  kind: FieldKind;
  locale: string;
  value: string;
  onChange: (value: string) => void;
  /** The label's id; each segment is read as its field name and this label. */
  labelledBy: string;
  describedBy?: string;
  id?: string;
  name?: string;
  /** The segments are a group of their own, named by the label. */
  group?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  emptyLabel?: string;
  className?: string;
}) {
  const layout = useMemo(() => segmentLayout(locale, kind), [locale, kind]);
  const baseId = useId();
  const [values, setValues] = useState(() => valuesOf(kind, value));
  const [seen, setSeen] = useState(value);
  const emitted = useRef(value);
  if (value !== seen) {
    setSeen(value);
    setValues(valuesOf(kind, value));
  }
  const latest = useRef(values);
  useInsertionEffect(() => {
    emitted.current = seen;
    latest.current = values;
  });
  const buffer = useRef("");
  const segments = useRef<(HTMLSpanElement | null)[]>([]);
  const container = useRef<HTMLDivElement>(null);
  const inDisabledFieldset = useFieldsetDisabled(container);
  const disabled = switchedOff || inDisabledFieldset;
  const types = layout.parts.flatMap((part) => (part.type === "literal" ? [] : [part.type]));

  const update = (next: SegmentValues) => {
    latest.current = next;
    setValues(next);
    const text = textOf(kind, next);
    if (text === emitted.current) return;
    emitted.current = text;
    setSeen(text);
    onChange(text);
  };
  const settle = () => update(withDayInMonth(latest.current));
  const focusAt = (index: number) => segments.current[index]?.focus();
  const set = (type: SegmentType, shown: number) => update(withShown(type, shown, latest.current, layout.hour12));

  const input = (index: number, key: string) => {
    const type = types[index];
    if (type === "dayPeriod") {
      const typed = key.toLocaleLowerCase(locale);
      const period = layout.dayPeriods.findIndex((text) => text.toLocaleLowerCase(locale).startsWith(typed));
      if (period < 0) return;
      set(type, period);
      focusAt(index + 1);
      return;
    }
    if (/^[\s\p{P}]$/u.test(key)) {
      const typing = buffer.current !== "" && shownOf(type, latest.current, layout.hour12) !== undefined;
      if (typing) focusAt(index + 1);
      return;
    }
    if (!/^\d$/.test(key)) return;
    // Without the other segments: the month a day was in must not bound the day typed over it.
    const typed = typeDigit(buffer.current, key, limitsOf(type, {}, layout.hour12));
    buffer.current = typed.buffer;
    if (typed.shown !== undefined) set(type, typed.shown);
    if (!typed.advance) return;
    if (index === types.length - 1) settle();
    else focusAt(index + 1);
  };

  const erase = (index: number) => {
    const type = types[index];
    const shown = shownOf(type, latest.current, layout.hour12);
    if (shown === undefined) {
      focusAt(index - 1);
      return;
    }
    const erased = type === "dayPeriod" ? { buffer: "" } : eraseDigit(digitsOf(type, shown));
    buffer.current = erased.buffer;
    update(
      erased.shown === undefined
        ? without(type, latest.current)
        : withShown(type, erased.shown, latest.current, layout.hour12),
    );
  };

  const stepBy = (index: number, by: number | "min" | "max") => {
    const type = types[index];
    const limits = limitsOf(type, latest.current, layout.hour12);
    const shown = shownOf(type, latest.current, layout.hour12);
    buffer.current = "";
    const next =
      typeof by === "string" ? limits[by] : step(shown, by, limits, startOf(type, new Date(), layout.hour12));
    update(withDayInMonth(withShown(type, next, latest.current, layout.hour12)));
  };

  const handlers = useRef({ input, erase });
  useInsertionEffect(() => {
    handlers.current = { input, erase };
  });
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    // Touch keyboards send beforeinput without a usable keydown. What a keyboard composes cannot be refused: see below.
    const onBeforeInput = (event: InputEvent) => {
      const index = segments.current.indexOf(event.target as HTMLSpanElement);
      if (index < 0 || event.inputType === "insertCompositionText") return;
      event.preventDefault();
      if (readOnly || disabled) return;
      if (event.inputType.startsWith("delete")) {
        handlers.current.erase(index);
        return;
      }
      typeFrom(index, event.data ?? "");
    };
    const typeFrom = (index: number, text: string) => {
      let at = index;
      for (const key of text) {
        handlers.current.input(at, key);
        at = Math.max(segments.current.indexOf(element.ownerDocument.activeElement as HTMLSpanElement), at);
      }
    };
    // A keyboard that composes writes into the segment itself: once it is done, its text is taken out and typed as keys.
    let own = "";
    const onCompositionStart = (event: CompositionEvent) => {
      own = (event.target as HTMLElement).textContent ?? "";
    };
    const onCompositionEnd = (event: CompositionEvent) => {
      const index = segments.current.indexOf(event.target as HTMLSpanElement);
      if (index < 0) return;
      (event.target as HTMLElement).textContent = own;
      if (!readOnly && !disabled) typeFrom(index, event.data);
    };
    element.addEventListener("beforeinput", onBeforeInput);
    element.addEventListener("compositionstart", onCompositionStart);
    element.addEventListener("compositionend", onCompositionEnd);
    return () => {
      element.removeEventListener("beforeinput", onBeforeInput);
      element.removeEventListener("compositionstart", onCompositionStart);
      element.removeEventListener("compositionend", onCompositionEnd);
    };
  }, [readOnly, disabled]);

  useEffect(() => {
    const label = document.getElementById(labelledBy);
    if (!label || disabled) return;
    const focusFirst = () => segments.current[0]?.focus();
    label.addEventListener("click", focusFirst);
    return () => label.removeEventListener("click", focusFirst);
  }, [labelledBy, disabled]);

  // As a native field does: through the form's first submit button, and not at all while that is disabled.
  const submit = () => {
    const form = container.current?.closest("form");
    if (!form) return;
    flushSync(settle);
    const button = [...form.elements].find(
      (element): element is HTMLButtonElement | HTMLInputElement => "type" in element && element.type === "submit",
    );
    if (!button?.disabled) form.requestSubmit(button);
  };

  const onKeyDown = (index: number) => (event: KeyboardEvent<HTMLSpanElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const moves: Record<string, number | "min" | "max"> = {
      ArrowUp: 1,
      ArrowDown: -1,
      PageUp: pageSteps[types[index]],
      PageDown: -pageSteps[types[index]],
      Home: "min",
      End: "max",
    };
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
      focusAt(index + ((event.key === "ArrowLeft") === rtl ? 1 : -1));
    } else if (event.key in moves) {
      event.preventDefault();
      if (!readOnly) stepBy(index, moves[event.key]);
    } else if (event.key === "Enter") {
      event.preventDefault();
      submit();
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      if (!readOnly) erase(index);
    } else if (event.key.length === 1) {
      event.preventDefault();
      if (!readOnly) input(index, event.key);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || event.target !== event.currentTarget) return;
    event.preventDefault();
    const empty = types.findIndex((type) => shownOf(type, latest.current, layout.hour12) === undefined);
    focusAt(empty < 0 ? 0 : empty);
  };

  const segmentAt = layout.parts.map(
    (_, position) => layout.parts.slice(0, position).filter((part) => part.type !== "literal").length,
  );
  return (
    <div
      ref={container}
      id={id}
      className={className}
      role={group ? "group" : undefined}
      aria-labelledby={group ? labelledBy : undefined}
      aria-describedby={group ? describedBy : undefined}
      aria-disabled={group && disabled ? true : undefined}
      data-disabled={disabled || undefined}
      data-invalid={invalid || undefined}
      onPointerDown={onPointerDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) settle();
      }}
    >
      {layout.parts.map((part, position) => {
        if (part.type === "literal") {
          return (
            <span key={position} aria-hidden className="di-date-segment" data-type="literal">
              {part.text}
            </span>
          );
        }
        const at = segmentAt[position];
        const type = part.type;
        const shown = shownOf(type, values, layout.hour12);
        const limits = limitsOf(type, values, layout.hour12);
        const empty = shown === undefined;
        const text = empty
          ? layout.placeholders[type]
          : type === "dayPeriod"
            ? layout.dayPeriods[shown]
            : digitsOf(type, shown);
        const valueText = empty
          ? emptyLabel
          : type === "month"
            ? `${shown} – ${layout.monthName(shown)}`
            : type === "hour" && layout.hour12
              ? layout.hourText(values.hour ?? 0)
              : text;
        const segmentId = `${baseId}-${type}`;
        return (
          // eslint-disable-next-line jsx-a11y/interactive-supports-focus -- a disabled segment leaves the tab order, as a disabled input does
          <span
            key={position}
            ref={(element) => {
              segments.current[at] = element;
            }}
            id={segmentId}
            role="spinbutton"
            aria-label={layout.names[type]}
            aria-labelledby={`${segmentId} ${labelledBy}`}
            aria-describedby={at === 0 ? describedBy : undefined}
            aria-valuenow={shown}
            aria-valuetext={valueText}
            aria-valuemin={limits.min}
            aria-valuemax={limits.max}
            aria-invalid={invalid || undefined}
            aria-required={required || undefined}
            aria-readonly={readOnly || undefined}
            aria-disabled={disabled || undefined}
            contentEditable={!disabled}
            suppressContentEditableWarning
            spellCheck={false}
            autoCorrect="off"
            enterKeyHint={at === types.length - 1 ? "done" : "next"}
            inputMode={type === "dayPeriod" ? "text" : "numeric"}
            tabIndex={disabled ? undefined : 0}
            className="di-date-segment di-hit"
            data-type={type}
            data-placeholder={empty || undefined}
            data-disabled={disabled || undefined}
            data-invalid={invalid || undefined}
            onKeyDown={onKeyDown(at)}
            onFocus={() => {
              buffer.current = "";
            }}
          >
            {text}
          </span>
        );
      })}
      <input type="hidden" name={name} disabled={switchedOff} value={textOf(kind, values)} />
    </div>
  );
}
