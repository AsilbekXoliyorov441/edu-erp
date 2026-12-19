import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "../../lib/cn";

/** A day as `YYYY-MM-DD`: no time, no zone. */
export type Day = string;

/** The words a calendar needs, from the app's i18n. Months full ("Oktyabr"), weekdays short, Monday first. */
export interface CalendarWords {
  months: readonly string[];
  weekdays: readonly string[];
  previous: string;
  next: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
export const dayOf = (year: number, month: number, date: number): Day => `${String(year)}-${pad(month + 1)}-${pad(date)}`;
export function today(): Day {
  const now = new Date();
  return dayOf(now.getFullYear(), now.getMonth(), now.getDate());
}
export function addDays(day: Day, days: number): Day {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const at = new Date(Date.UTC(y, m - 1, d + days));
  return at.toISOString().slice(0, 10);
}
const parts = (day: Day) => day.split("-").map(Number) as [number, number, number];

interface CalendarProps {
  /** The chosen day, or the chosen span's ends. */
  value: { from: Day | null; to: Day | null };
  /** A day was pressed (or Enter on it). */
  onPick: (day: Day) => void;
  /** Days outside are shown and not offered. */
  min?: Day;
  max?: Day;
  words: CalendarWords;
  /** The month shown first; else the chosen day's, else today's. */
  month?: Day;
}

/**
 * A month as a grid, Monday first: today ringed, the chosen day (or span)
 * filled, the days between tinted. Arrows move a day or a week, PageUp/Down
 * a month, Enter picks; a real grid to a screen reader.
 */
export function Calendar({ value, onPick, min, max, words, month }: CalendarProps) {
  const start = month ?? value.from ?? today();
  const [[year, monthIndex], setShown] = useState<[number, number]>(() => {
    const [y, m] = parts(start);
    return [y, m - 1];
  });
  const [focus, setFocus] = useState<Day>(value.from ?? today());
  const grid = useRef<HTMLDivElement>(null);
  const now = today();

  // The focused day is in the month shown; moving past an edge turns the page.
  useEffect(() => {
    const [y, m] = parts(focus);
    if (y !== year || m - 1 !== monthIndex) setShown([y, m - 1]);
  }, [focus, year, monthIndex]);

  const first = new Date(Date.UTC(year, monthIndex, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: (Day | null)[] = [...Array.from({ length: lead }, () => null), ...Array.from({ length: days }, (_, i) => dayOf(year, monthIndex, i + 1))];
  while (cells.length % 7 !== 0) cells.push(null);

  const allowed = (day: Day) => (min === undefined || day >= min) && (max === undefined || day <= max);
  // Turning the page takes the keyboard's day along, to the 1st of the month shown.
  const turn = (by: number) => {
    const at = new Date(Date.UTC(year, monthIndex + by, 1));
    setShown([at.getUTCFullYear(), at.getUTCMonth()]);
    setFocus(dayOf(at.getUTCFullYear(), at.getUTCMonth(), 1));
  };
  const { from, to } = value;

  return (
    <div className="flex w-[252px] flex-col gap-2">
      <div className="flex items-center justify-between">
        <button type="button" aria-label={words.previous} onClick={() => { turn(-1); }} className="flex size-7 items-center justify-center rounded-md text-faint hover:bg-control hover:text-fg">
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <span aria-live="polite" className="text-sm font-semibold">
          {words.months[monthIndex]} {year}
        </span>
        <button type="button" aria-label={words.next} onClick={() => { turn(1); }} className="flex size-7 items-center justify-center rounded-md text-faint hover:bg-control hover:text-fg">
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
      <div
        ref={grid}
        role="grid"
        aria-label={`${words.months[monthIndex] ?? ""} ${String(year)}`}
        onKeyDown={(event) => {
          const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
          if (event.key in step) {
            event.preventDefault();
            const next = addDays(focus, step[event.key] ?? 0);
            setFocus(next);
            requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus());
          } else if (event.key === "PageUp" || event.key === "PageDown") {
            event.preventDefault();
            const [y, m, d] = parts(focus);
            const at = new Date(Date.UTC(y, m - 1 + (event.key === "PageUp" ? -1 : 1), d));
            const next = at.toISOString().slice(0, 10);
            setFocus(next);
            requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus());
          }
        }}
        className="grid grid-cols-7 gap-y-0.5"
      >
        {words.weekdays.map((name) => (
          <span key={name} role="columnheader" className="flex h-7 items-center justify-center text-2xs font-medium text-faint">
            {name}
          </span>
        ))}
        {cells.map((day, index) => {
          if (day === null) return <span key={`blank-${String(index)}`} role="gridcell" />;
          const chosen = day === from || day === to;
          const between = from !== null && to !== null && day > from && day < to;
          const ok = allowed(day);
          return (
            <span key={day} role="gridcell" className={cn("flex justify-center", between && "bg-accent-soft", day === from && to !== null && from !== to && "rounded-l-md bg-accent-soft", day === to && from !== null && from !== to && "rounded-r-md bg-accent-soft")}>
              <button
                type="button"
                data-day={day}
                tabIndex={day === focus ? 0 : -1}
                disabled={!ok}
                aria-pressed={chosen}
                aria-current={day === now ? "date" : undefined}
                onClick={() => {
                  setFocus(day);
                  onPick(day);
                }}
                className={cn(
                  "num flex size-8 items-center justify-center rounded-md text-sm transition-colors disabled:pointer-events-none disabled:opacity-30",
                  chosen ? "bg-accent font-semibold text-on-accent" : "text-fg hover:bg-control",
                  day === now && !chosen && "ring-1 ring-line-strong",
                )}
              >
                {parts(day)[2]}
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
}
