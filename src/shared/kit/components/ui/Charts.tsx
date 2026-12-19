import { useId, useState, type ReactNode } from "react";

import { cn } from "../../lib/cn";

/**
 * Charts drawn by hand in SVG and HTML: no library, the tokens' colours,
 * the counts up the side on a round scale, a card per point on hover, and
 * the same numbers as a table for a screen reader. Each takes the words of
 * its states from the caller.
 */

export type SeriesColor = 1 | 2 | 3 | 4 | 5;

const STROKE: Record<SeriesColor, string> = { 1: "text-chart-1", 2: "text-chart-2", 3: "text-chart-3", 4: "text-chart-4", 5: "text-chart-5" };
const FILL: Record<SeriesColor, string> = { 1: "bg-chart-1", 2: "bg-chart-2", 3: "bg-chart-3", 4: "bg-chart-4", 5: "bg-chart-5" };

export interface Series {
  name: string;
  values: readonly number[];
  color?: SeriesColor;
}

/** A round top for the scale (1, 2, 2.5, 5 × 10ⁿ) and its four steps. */
function scaleOf(max: number): number[] {
  if (max <= 0) return [0, 1];
  const power = 10 ** Math.floor(Math.log10(max));
  const top = [1, 2, 2.5, 5, 10].map((step) => step * power).find((value) => value >= max) ?? max;
  return [0, top / 4, top / 2, (top * 3) / 4, top];
}

const plain = (value: number) => String(Math.round(value * 100) / 100);

/** The counts up the side and the hairlines across, behind a chart's marks. */
function Grid({ scale, format }: { scale: number[]; format: (value: number) => string }) {
  const top = scale.at(-1) ?? 1;
  return (
    <>
      {scale.map((value) => (
        <div key={value} aria-hidden="true" style={{ bottom: `${String((value / top) * 100)}%` }} className="absolute inset-x-0 flex translate-y-1/2 items-center">
          <span className="num -ml-10 w-8 shrink-0 text-right text-2xs text-faint">{format(value)}</span>
          <span className={cn("ml-2 h-px grow", value === 0 ? "bg-line-strong" : "bg-line")} />
        </div>
      ))}
    </>
  );
}

/** The same numbers as a table, for whoever cannot see the picture. */
function DataTable({ label, labels, series, format }: { label: string; labels: readonly string[]; series: readonly Series[]; format: (value: number) => string }) {
  return (
    <table className="sr-only">
      <caption>{label}</caption>
      <thead>
        <tr>
          <th scope="col" />
          {series.map((each) => (
            <th key={each.name} scope="col">{each.name}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {labels.map((name, index) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            {series.map((each) => (
              <td key={each.name}>{format(each.values[index] ?? 0)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** What each colour is, under or beside a chart. */
export function Legend({ items, className }: { items: readonly { name: string; color: SeriesColor; value?: ReactNode }[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted", className)}>
      {items.map((item) => (
        <li key={item.name} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("size-2 rounded-full", FILL[item.color])} />
          {item.name}
          {item.value !== undefined && <span className="num font-semibold text-fg">{item.value}</span>}
        </li>
      ))}
    </ul>
  );
}

/** The card over a hovered point: its label and each series' value. */
function PointCard({ title, rows, left }: { title: string; rows: readonly { name: string; color: SeriesColor; value: string }[]; left: number }) {
  return (
    <div
      aria-hidden="true"
      style={{ left: `${String(left)}%` }}
      className={cn(
        "pointer-events-none absolute top-0 z-10 flex min-w-32 flex-col gap-1 rounded-lg border border-line-strong bg-raised px-2.5 py-2 text-xs shadow-pop",
        left > 60 ? "-translate-x-[calc(100%+10px)]" : "translate-x-2.5",
      )}
    >
      <span className="text-faint">{title}</span>
      {rows.map((row) => (
        <span key={row.name} className="flex items-center gap-2">
          <span className={cn("size-2 rounded-full", FILL[row.color])} />
          <span className="grow text-muted">{row.name}</span>
          <span className="num font-semibold text-fg">{row.value}</span>
        </span>
      ))}
    </div>
  );
}

interface ChartProps {
  /** What the chart shows, for a screen reader and its table. */
  label: string;
  /** The points along the bottom: days, hours, months. */
  labels: readonly string[];
  series: readonly Series[];
  /** How a value is written: a count, a sum (`1,2 mln`). */
  format?: (value: number) => string;
  height?: number;
  /** Shown instead when every value is zero. */
  empty: string;
  className?: string;
}

/**
 * Values over time: a line per series, the area under the first faded, a
 * point on each value. Hovering a column shows all the series there.
 */
export function LineChart({ label, labels, series, format = plain, height = 220, empty, className }: ChartProps) {
  const gradient = useId();
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(0, ...series.flatMap((each) => each.values));
  const scale = scaleOf(max);
  const top = scale.at(-1) ?? 1;
  const count = labels.length;
  const x = (index: number) => (count <= 1 ? 50 : (index / (count - 1)) * 100);
  const y = (value: number) => 100 - (value / top) * 100;
  const path = (values: readonly number[]) =>
    values
      .map((value, index) => {
        if (index === 0) return `M${String(x(0))},${String(y(value))}`;
        const middle = (x(index - 1) + x(index)) / 2;
        return `C${String(middle)},${String(y(values[index - 1] ?? 0))} ${String(middle)},${String(y(value))} ${String(x(index))},${String(y(value))}`;
      })
      .join(" ");
  const step = Math.max(1, Math.ceil(count / 8));

  return (
    <figure className={cn("flex flex-col gap-2", className)}>
      <DataTable label={label} labels={labels} series={series} format={format} />
      <div aria-hidden="true" className="relative ml-10" style={{ height }} onMouseLeave={() => { setAt(null); }}>
        <Grid scale={scale} format={format} />
        {max === 0 ? (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-faint">{empty}</p>
        ) : (
          // The faded area is the first series' colour: the gradient reads the svg's own colour.
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={cn("absolute inset-0 size-full overflow-visible", STROKE[series[0]?.color ?? 1])}>
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="currentColor" stopOpacity="0.28" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            {series.map((each, index) => (
              <g key={each.name} className={STROKE[each.color ?? ((index % 5) + 1) as SeriesColor]}>
                {index === 0 && <path d={`${path(each.values)} L100,100 L0,100 Z`} fill={`url(#${gradient})`} />}
                <path d={path(each.values)} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </g>
            ))}
          </svg>
        )}
        {max > 0 && (
          <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${String(count)}, minmax(0, 1fr))`, marginInline: count > 1 ? `-${String(50 / (count - 1))}%` : 0 }}>
            {labels.map((name, index) => (
              <div key={name} className="relative" onMouseEnter={() => { setAt(index); }}>
                {at === index && <span className="absolute inset-y-0 left-1/2 w-px bg-line-strong" />}
              </div>
            ))}
          </div>
        )}
        {at !== null &&
          series.map((each, index) => (
            <span
              key={each.name}
              style={{ left: `${String(x(at))}%`, top: `${String(y(each.values[at] ?? 0))}%` }}
              className={cn("pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface", FILL[each.color ?? ((index % 5) + 1) as SeriesColor])}
            />
          ))}
        {at !== null && (
          <PointCard
            title={labels[at] ?? ""}
            left={x(at)}
            rows={series.map((each, index) => ({ name: each.name, color: each.color ?? (((index % 5) + 1) as SeriesColor), value: format(each.values[at] ?? 0) }))}
          />
        )}
      </div>
      <div aria-hidden="true" className="relative ml-10 h-4 text-2xs text-faint">
        {labels.map((name, index) =>
          // Every `step`-th label, and the last; one that would crowd the last gives way.
          (index % step === 0 && count - 1 - index >= Math.ceil(step / 2) + 1) || index === count - 1 ? (
            <span key={name} style={{ left: `${String(x(index))}%` }} className={cn("num absolute whitespace-nowrap", index === 0 ? "" : index === count - 1 ? "-translate-x-full" : "-translate-x-1/2")}>
              {name}
            </span>
          ) : null,
        )}
      </div>
    </figure>
  );
}

/** Amounts side by side: a bar per label (several series grouped), the hovered column lit. */
export function BarChart({ label, labels, series, format = plain, height = 220, empty, className }: ChartProps) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(0, ...series.flatMap((each) => each.values));
  const scale = scaleOf(max);
  const top = scale.at(-1) ?? 1;
  const count = labels.length;
  const step = Math.max(1, Math.ceil(count / 12));
  return (
    <figure className={cn("flex flex-col gap-2", className)}>
      <DataTable label={label} labels={labels} series={series} format={format} />
      <div aria-hidden="true" className="relative ml-10" style={{ height }} onMouseLeave={() => { setAt(null); }}>
        <Grid scale={scale} format={format} />
        {max === 0 ? (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-faint">{empty}</p>
        ) : (
          <div className="absolute inset-0 ml-2 grid gap-[6%]" style={{ gridTemplateColumns: `repeat(${String(count)}, minmax(0, 1fr))` }}>
            {labels.map((name, index) => (
              <div key={name} onMouseEnter={() => { setAt(index); }} className={cn("relative flex items-end justify-center gap-[8%] rounded-t-sm", at === index && "bg-raised/70")}>
                {series.map((each, seriesIndex) => (
                  <span
                    key={each.name}
                    style={{ height: `${String(((each.values[index] ?? 0) / top) * 100)}%` }}
                    className={cn("w-full max-w-7 min-h-px rounded-t-[3px] transition-opacity", FILL[each.color ?? (((seriesIndex % 5) + 1) as SeriesColor)], at !== null && at !== index && "opacity-50")}
                  />
                ))}
              </div>
            ))}
          </div>
        )}
        {at !== null && (
          <PointCard
            title={labels[at] ?? ""}
            left={((at + 0.5) / count) * 100}
            rows={series.map((each, index) => ({ name: each.name, color: each.color ?? (((index % 5) + 1) as SeriesColor), value: format(each.values[at] ?? 0) }))}
          />
        )}
      </div>
      <div aria-hidden="true" className="ml-12 grid text-2xs text-faint" style={{ gridTemplateColumns: `repeat(${String(count)}, minmax(0, 1fr))` }}>
        {labels.map((name, index) => (
          <span key={name} className="num truncate text-center">{index % step === 0 ? name : ""}</span>
        ))}
      </div>
    </figure>
  );
}

/** Parts of a whole (payment methods, services): a ring, the total in its middle, the parts listed with their shares. */
export function DonutChart({
  label,
  parts,
  total,
  caption,
  format = plain,
  empty,
  className,
}: {
  label: string;
  parts: readonly { name: string; value: number; color: SeriesColor }[];
  /** In the ring's middle: the whole, written as the caller likes. */
  total: string;
  caption: string;
  format?: (value: number) => string;
  empty: string;
  className?: string;
}) {
  const [at, setAt] = useState<number | null>(null);
  const sum = parts.reduce((all, part) => all + part.value, 0);
  let start = 0;
  return (
    <figure className={cn("flex flex-wrap items-center gap-6", className)}>
      <figcaption className="sr-only">{label}</figcaption>
      <div className="relative size-36 shrink-0">
        <svg viewBox="0 0 36 36" aria-hidden="true" className="size-full -rotate-90">
          <circle cx="18" cy="18" r="15.9155" fill="none" strokeWidth="3.6" className="stroke-control" />
          {sum > 0 &&
            parts.map((part, index) => {
              const share = (part.value / sum) * 100;
              const gap = parts.length > 1 ? 0.8 : 0;
              const dash = `${String(Math.max(0, share - gap))} ${String(100 - Math.max(0, share - gap))}`;
              const offset = -start;
              start += share;
              return (
                <circle
                  key={part.name}
                  cx="18"
                  cy="18"
                  r="15.9155"
                  fill="none"
                  strokeWidth={at === index ? 4.6 : 3.6}
                  strokeDasharray={dash}
                  strokeDashoffset={offset}
                  className={cn("transition-[stroke-width,opacity] duration-150", STROKE[part.color], at !== null && at !== index && "opacity-40")}
                  stroke="currentColor"
                  onMouseEnter={() => { setAt(index); }}
                  onMouseLeave={() => { setAt(null); }}
                />
              );
            })}
        </svg>
        <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="num text-lg leading-6 font-semibold">{sum === 0 ? "—" : at === null ? total : format(parts[at]?.value ?? 0)}</span>
          <span className="text-2xs text-faint">{sum === 0 ? empty : at === null ? caption : parts[at]?.name}</span>
        </span>
      </div>
      <ul className="flex min-w-40 grow flex-col gap-1.5">
        {parts.map((part, index) => (
          <li
            key={part.name}
            onMouseEnter={() => { setAt(index); }}
            onMouseLeave={() => { setAt(null); }}
            className={cn("flex items-center gap-2 rounded-md px-1.5 py-1 text-sm transition-colors", at === index && "bg-raised")}
          >
            <span aria-hidden="true" className={cn("size-2.5 rounded-sm", FILL[part.color])} />
            <span className="grow text-muted">{part.name}</span>
            <span className="num font-semibold">{format(part.value)}</span>
            <span className="num w-10 text-right text-xs text-faint">{sum === 0 ? "—" : `${String(Math.round((part.value / sum) * 100))}%`}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
