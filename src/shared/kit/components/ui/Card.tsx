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
  }: {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  flush?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className="panel" aria-label={title}>
      {title !== undefined && (
        <div className="panel-head">
          <div>
            <h2>{title}</h2>
            {description !== undefined && <p className="panel-sub">{description}</p>}
          </div>
          {actions !== undefined && <div>{actions}</div>}
        </div>
      )}
      <div>{children}</div>
    </section>
  );
}

/** What is known of a thing, label and value side by side; values line up. */
export function Details({ items }: { items: readonly { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className="details">
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One number with what it is: a figure on a detail page or above a list. No icon squares, no trend art. */
export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {note !== undefined && <span className="stat-sub">{note}</span>}
    </div>
  );
}
