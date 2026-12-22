import { useCallback, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type CalendarDate, startOfMonth } from "@internationalized/date";
import { DayPicker, getDefaultClassNames, type Matcher } from "react-day-picker";
import { CalendarDay } from "./CalendarDay";
import { CalendarHeading } from "./CalendarHeading";
import { calendarText, fromDate, toDate } from "./calendarText";

export type DayRange = { start: CalendarDate; end: CalendarDate };

const unstyled = Object.fromEntries(Object.keys(getDefaultClassNames()).map((key) => [key, ""]));
const NoCaption = () => <></>;
const components = { DayButton: CalendarDay, MonthCaption: NoCaption };

const ordered = (a: CalendarDate, b: CalendarDate): DayRange =>
  a.compare(b) <= 0 ? { start: a, end: b } : { start: b, end: a };

/**
 * One or two month grids under one header: the previous and next buttons
 * and a month and a year select, which jump to any month at once. Arrows move by day and week, Page Up and Page Down
 * by month (with Shift by year) and no further than `min` and `max`, Home and End to the month's first and last
 * day, Enter picks. A range is picked as two days; between them the band
 * follows the pointer or the focus.
 */
export function MonthCalendar({
  locale,
  weekStartsOn,
  months = 1,
  today,
  min,
  max,
  range,
  selected,
  focusDay,
  onSelect,
  labels,
  gridLabel,
  className,
  monthsClassName,
}: {
  locale: string;
  weekStartsOn: number;
  months?: number;
  today: CalendarDate;
  min?: CalendarDate | null;
  max?: CalendarDate | null;
  /**
   * Picks a first and a last day instead of one day. The caller holds the first until the last is picked, so it can
   * wait for it or drop it.
   */
  range?: { first: CalendarDate | null; onFirst: (day: CalendarDate | null) => void };
  selected: DayRange | null;
  /** Where the keyboard starts; its month is shown first. A newly selected last day takes over. */
  focusDay: CalendarDate;
  onSelect: (range: DayRange) => void;
  labels: { previous: string; next: string; month?: string; year?: string };
  /** Read before each month's name. */
  gridLabel?: string;
  className?: string;
  monthsClassName?: string;
}) {
  const text = useMemo(() => calendarText(locale), [locale]);
  const within = (day: CalendarDate) => (min && day.compare(min) < 0 ? min : max && day.compare(max) > 0 ? max : day);
  const [month, setMonth] = useState(() => startOfMonth(within(focusDay)));
  const [target, setTarget] = useState(() => within(focusDay));
  const [followed, setFollowed] = useState(selected?.end.toString());
  const anchor = range?.first ?? null;
  const [hover, setHover] = useState<CalendarDate | null>(null);
  const last = month.add({ months: months - 1 });
  const goTo = (day: CalendarDate) => {
    setTarget(day);
    if (day.compare(month) < 0 || startOfMonth(day).compare(last) > 0) setMonth(startOfMonth(day));
  };
  const end = selected?.end;
  // A year still being typed (2, 20, 202) is not followed.
  if (end && end.year >= 1000 && end.toString() !== followed) {
    setFollowed(end.toString());
    goTo(within(end));
  }

  const root = useRef<HTMLDivElement>(null);
  const [rtl, setRtl] = useState(false);
  const attach = useCallback((element: HTMLDivElement | null) => {
    root.current = element;
    if (element) setRtl(getComputedStyle(element).direction === "rtl");
  }, []);

  const shown = anchor ? ordered(anchor, hover ?? anchor) : selected;
  const disabled: Matcher[] = [...(min ? [{ before: toDate(min) }] : []), ...(max ? [{ after: toDate(max) }] : [])];
  const canGoBack = !min || month.compare(startOfMonth(min)) > 0;
  const canGoOn = !max || last.compare(startOfMonth(max)) < 0;
  const pick = (date: Date) => {
    const day = fromDate(date);
    if (!range) onSelect({ start: day, end: day });
    else if (!anchor) {
      range.onFirst(day);
      setHover(day);
    } else {
      range.onFirst(null);
      setHover(null);
      onSelect(ordered(anchor, day));
    }
  };
  const follow = (date: Date) => {
    if (anchor) setHover(fromDate(date));
  };
  // The day picker does not move at all when a month or a year on lies beyond `min` or `max`.
  const pageToBound = (from: CalendarDate, event: KeyboardEvent) => {
    if (event.key !== "PageUp" && event.key !== "PageDown") return;
    const page = event.shiftKey ? { years: 1 } : { months: 1 };
    const next = event.key === "PageUp" ? from.subtract(page) : from.add(page);
    const bound = within(next);
    if (bound === next) return;
    flushSync(() => goTo(bound));
    root.current?.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]')?.focus();
  };

  return (
    <div ref={attach} className={className}>
      <header className="di-calendar-head">
        <button
          type="button"
          className="di-calendar-nav"
          aria-label={labels.previous}
          disabled={!canGoBack}
          onClick={() => setMonth(month.subtract({ months: 1 }))}
        >
          <ChevronLeft aria-hidden />
        </button>
        <div className="di-calendar-heading">
          <span className="di-calendar-live di-sr" aria-live="polite">
            {text.heading(toDate(month), toDate(last))}
          </span>
          <CalendarHeading
            month={month}
            locale={locale}
            today={today}
            min={min}
            max={max}
            labels={{ month: labels.month ?? "Month", year: labels.year ?? "Year" }}
            onMonth={setMonth}
          />
          {months > 1 ? <span aria-hidden>– {text.month(toDate(last))}</span> : null}
        </div>
        <button
          type="button"
          className="di-calendar-nav"
          aria-label={labels.next}
          disabled={!canGoOn}
          onClick={() => setMonth(month.add({ months: 1 }))}
        >
          <ChevronRight aria-hidden />
        </button>
      </header>
      <DayPicker
        lang={locale}
        dir={rtl ? "rtl" : "ltr"}
        month={toDate(month)}
        onMonthChange={(date) => {
          const next = fromDate(date);
          setMonth(next.compare(month) > 0 ? next.subtract({ months: months - 1 }) : next);
        }}
        numberOfMonths={months}
        weekStartsOn={(((Math.trunc(weekStartsOn) % 7) + 7) % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6}
        today={toDate(today)}
        startMonth={min ? toDate(min) : undefined}
        endMonth={max ? toDate(max) : undefined}
        disabled={disabled}
        hideNavigation
        onDayClick={pick}
        onDayMouseEnter={follow}
        onDayKeyDown={(date, _modifiers, event) => pageToBound(fromDate(date), event)}
        onDayFocus={(date) => {
          setTarget(fromDate(date));
          follow(date);
        }}
        modifiers={{
          focused: toDate(target),
          selected: shown ? { from: toDate(shown.start), to: toDate(shown.end) } : false,
          start: shown ? toDate(shown.start) : false,
          end: shown ? toDate(shown.end) : false,
        }}
        formatters={{ formatDay: text.dayNumber, formatWeekdayName: text.weekday }}
        labels={{
          labelGrid: (date) => (gridLabel ? `${gridLabel}, ` : "") + text.month(date),
          labelDayButton: (date, modifiers) => text.day(date, modifiers.today),
          labelWeekday: text.weekdayName,
        }}
        classNames={{ ...unstyled, months: monthsClassName ?? "", month_grid: "di-calendar-grid" }}
        components={components}
      />
    </div>
  );
}
