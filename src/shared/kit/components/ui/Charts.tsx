import { useId, useState, type ReactNode } from "react";

import { cn } from "../../lib/cn";

/**
 * Charts drawn by hand in SVG and HTML: no library, the tokens' colours,
 * the counts up the side on a round scale, a card per point on hover, and
 * the same numbers as a table for a screen reader. Each takes the words of
 * its states from the caller.
 */

export type SeriesColor = 1 | 2 | 3 | 4 | 5;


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
        <div key={value} aria-hidden="true" style={{ bottom: `${String((value / top) * 100)}%` }}>
          <span>{format(value)}</span>
          <span />
        </div>
      ))}
    </>
  );
}

/** The same numbers as a table, for whoever cannot see the picture. */
function DataTable({ label, labels, series, format }: { label: string; labels: readonly string[]; series: readonly Series[]; format: (value: number) => string }) {
  return (
    <table>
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
export function Legend({ items }: { items: readonly { name: string; color: SeriesColor; value?: ReactNode }[]; className?: string }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.name}>
          <span aria-hidden="true" />
          {item.name}
          {item.value !== undefined && <span>{item.value}</span>}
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
    >
      <span>{title}</span>
      {rows.map((row) => (
        <span key={row.name}>
          <span />
          <span>{row.name}</span>
          <span>{row.value}</span>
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
export function LineChart({ label, labels, series, format = plain, height = 220, empty }: ChartProps) {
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
    <figure>
      <DataTable label={label} labels={labels} series={series} format={format} />
      <div aria-hidden="true"  style={{ height }} onMouseLeave={() => { setAt(null); }}>
        <Grid scale={scale} format={format} />
        {max === 0 ? (
          <p>{empty}</p>
        ) : (
          // The faded area is the first series' colour: the gradient reads the svg's own colour.
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="currentColor" stopOpacity="0.28" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            {series.map((each, index) => (
              <g key={each.name}>
                {index === 0 && <path d={`${path(each.values)} L100,100 L0,100 Z`} fill={`url(#${gradient})`} />}
                <path d={path(each.values)} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </g>
            ))}
          </svg>
        )}
        {max > 0 && (
          <div  style={{ gridTemplateColumns: `repeat(${String(count)}, minmax(0, 1fr))`, marginInline: count > 1 ? `-${String(50 / (count - 1))}%` : 0 }}>
            {labels.map((name, index) => (
              <div key={name}  onMouseEnter={() => { setAt(index); }}>
                {at === index && <span />}
              </div>
            ))}
          </div>
        )}
        {at !== null &&
          series.map((each, index) => (
            <span
              key={each.name}
              style={{ left: `${String(x(at))}%`, top: `${String(y(each.values[at] ?? 0))}%` }}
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
      <div aria-hidden="true">
        {labels.map((name, index) =>
          // Every `step`-th label, and the last; one that would crowd the last gives way.
          (index % step === 0 && count - 1 - index >= Math.ceil(step / 2) + 1) || index === count - 1 ? (
            <span key={name} style={{ left: `${String(x(index))}%` }}>
              {name}
            </span>
          ) : null,
        )}
      </div>
    </figure>
  );
}

/** Amounts side by side: a bar per label (several series grouped), the hovered column lit. */
export function BarChart({ label, labels, series, format = plain, height = 220, empty }: ChartProps) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(0, ...series.flatMap((each) => each.values));
  const scale = scaleOf(max);
  const top = scale.at(-1) ?? 1;
  const count = labels.length;
  const step = Math.max(1, Math.ceil(count / 12));
  return (
    <figure>
      <DataTable label={label} labels={labels} series={series} format={format} />
      <div aria-hidden="true"  style={{ height }} onMouseLeave={() => { setAt(null); }}>
        <Grid scale={scale} format={format} />
        {max === 0 ? (
          <p>{empty}</p>
        ) : (
          <div  style={{ gridTemplateColumns: `repeat(${String(count)}, minmax(0, 1fr))` }}>
            {labels.map((name, index) => (
              <div key={name} onMouseEnter={() => { setAt(index); }}>
                {series.map((each, seriesIndex) => (
                  <span
                    key={each.name}
                    style={{ height: `${String(((each.values[index] ?? 0) / top) * 100)}%` }}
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
      <div aria-hidden="true"  style={{ gridTemplateColumns: `repeat(${String(count)}, minmax(0, 1fr))` }}>
        {labels.map((name, index) => (
          <span key={name}>{index % step === 0 ? name : ""}</span>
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
    <figure>
      <figcaption>{label}</figcaption>
      <div>
        <svg viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r="15.9155" fill="none" strokeWidth="3.6" />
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
                  stroke="currentColor"
                  onMouseEnter={() => { setAt(index); }}
                  onMouseLeave={() => { setAt(null); }}
                />
              );
            })}
        </svg>
        <span>
          <span>{sum === 0 ? "—" : at === null ? total : format(parts[at]?.value ?? 0)}</span>
          <span>{sum === 0 ? empty : at === null ? caption : parts[at]?.name}</span>
        </span>
      </div>
      <ul>
        {parts.map((part, index) => (
          <li
            key={part.name}
            onMouseEnter={() => { setAt(index); }}
            onMouseLeave={() => { setAt(null); }}
          >
            <span aria-hidden="true" />
            <span>{part.name}</span>
            <span>{format(part.value)}</span>
            <span>{sum === 0 ? "—" : `${String(Math.round((part.value / sum) * 100))}%`}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
