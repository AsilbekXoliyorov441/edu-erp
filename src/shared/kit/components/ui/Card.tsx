import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

/**
 * A panel on the page: a title (and a line under it), its own actions at the
 * right, and what it holds. `flush` lets a table or a list reach the edges.
 * One level only: never a card in a card.
 */
export function Card({
  title,
  description,
  actions,
  flush = false,
  children,
  className,
}: {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  flush?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-label={title} className={cn("flex min-w-0 flex-col rounded-xl border border-line bg-surface", className)}>
      {title !== undefined && (
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="text-[18px] font-[750] tracking-[-0.02em]">{title}</h2>
            {description !== undefined && <p className="text-[14px] font-medium text-muted">{description}</p>}
          </div>
          {actions !== undefined && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
        </div>
      )}
      <div className={cn(!flush && "px-6 pb-6", title === undefined && !flush && "pt-6")}>{children}</div>
    </section>
  );
}

/** What is known of a thing, label and value side by side; values line up. */
export function Details({ items, className }: { items: readonly { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-[minmax(120px,max-content)_minmax(0,1fr)] gap-x-6", className)}>
      {items.map((item) => (
        <div key={item.label} className="col-span-2 grid grid-cols-subgrid border-b border-line py-2.5 last:border-b-0">
          <dt className="text-sm text-faint">{item.label}</dt>
          <dd className="min-w-0 text-sm break-words text-fg">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One number with what it is: a figure on a detail page or above a list. No icon squares, no trend art. */
export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-line bg-surface px-5 py-4">
      <span className="truncate text-xs text-faint">{label}</span>
      <span className="num text-xl font-semibold tracking-[-0.01em]">{value}</span>
      {note !== undefined && <span className="text-xs text-muted">{note}</span>}
    </div>
  );
}
