import { useMemo } from "react";
import { ChevronDown } from "lucide-react";
import { CalendarDate } from "@internationalized/date";
import "../../select/Select/Select.css";

/** How far back and ahead the year list reaches when no `min` or `max` bounds it. */
const yearsBack = 50;
const yearsAhead = 10;

function yearsOf(shown: number, today: CalendarDate, min?: CalendarDate | null, max?: CalendarDate | null): number[] {
  const first = min?.year ?? Math.min(today.year - yearsBack, shown);
  const last = max?.year ?? Math.max(today.year + yearsAhead, shown);
  return Array.from({ length: last - first + 1 }, (_, i) => last - i);
}

const firstOf = (year: number, month: number) => new CalendarDate(year, month, 1);

/**
 * The month and the year shown, each a native select, so a month years away
 * is two choices instead of many clicks. Months and years outside `min` and
 * `max` are not offered; a year whose shown month lies outside them shows
 * the nearest month inside.
 */
export function CalendarHeading({
  month,
  locale,
  today,
  min,
  max,
  labels,
  onMonth,
}: {
  month: CalendarDate;
  locale: string;
  today: CalendarDate;
  min?: CalendarDate | null;
  max?: CalendarDate | null;
  labels: { month: string; year: string };
  onMonth: (month: CalendarDate) => void;
}) {
  const names = useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { calendar: "gregory", month: "short" });
    return Array.from({ length: 12 }, (_, i) => format.format(new Date(2000, i, 1)));
  }, [locale]);
  const years = yearsOf(month.year, today, min, max);
  const outside = (candidate: CalendarDate) =>
    (min && candidate.compare(firstOf(min.year, min.month)) < 0) ||
    (max && candidate.compare(firstOf(max.year, max.month)) > 0);
  const inside = (candidate: CalendarDate) => {
    if (min && candidate.compare(firstOf(min.year, min.month)) < 0) return firstOf(min.year, min.month);
    if (max && candidate.compare(firstOf(max.year, max.month)) > 0) return firstOf(max.year, max.month);
    return candidate;
  };
  return (
    <>
      <span className="di-select di-calendar-select">
        <select
          className="di-control di-select-control"
          aria-label={labels.month}
          value={month.month}
          onChange={(event) => onMonth(firstOf(month.year, Number(event.target.value)))}
        >
          {names.map((name, i) => (
            <option key={name} value={i + 1} disabled={Boolean(outside(firstOf(month.year, i + 1)))}>
              {name}
            </option>
          ))}
        </select>
        <ChevronDown className="di-select-caret" aria-hidden />
      </span>
      <span className="di-select di-calendar-select">
        <select
          className="di-control di-select-control"
          aria-label={labels.year}
          value={month.year}
          onChange={(event) => onMonth(inside(firstOf(Number(event.target.value), month.month)))}
        >
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
        <ChevronDown className="di-select-caret" aria-hidden />
      </span>
    </>
  );
}
