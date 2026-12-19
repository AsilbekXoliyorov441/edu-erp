import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

/**
 * A page's body. `narrow` (forms, a thing's details, cards) is a centred
 * column; `wide` (tables of many columns) uses the whole width.
 */
export function Page({
  width = "narrow",
  children,
  }: {
  width?: "narrow" | "wide";
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="page-header"
    >
      {children}
    </div>
  );
}

/** The page's own head: its title, a line saying what it holds, and its one main action. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="page-header">
      <div className="page-heading">
        <h1 className="page-title">{title}</h1>
        {description !== undefined && <p className="page-subtitle">{description}</p>}
      </div>
      {actions !== undefined && <div className="page-actions">{actions}</div>}
    </div>
  );
}

/** A row over a list: its filters at the left, its search and switches at the right. */
export function Toolbar({ start, end }: { start?: ReactNode; end?: ReactNode }) {
  return (
    <div className="toolbar">
      <div className="toolbar-start">{start}</div>
      <div className="toolbar-end">{end}</div>
    </div>
  );
}
