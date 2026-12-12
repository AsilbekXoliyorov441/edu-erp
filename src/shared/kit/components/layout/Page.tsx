import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

/**
 * A page's body. `narrow` (forms, a thing's details, cards) is a centred
 * column; `wide` (tables of many columns) uses the whole width.
 */
export function Page({
  width = "narrow",
  children,
  className,
}: {
  width?: "narrow" | "wide";
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-col gap-6 px-6 pt-10 pb-12 max-md:px-4 max-md:pt-6",
        width === "narrow" ? "max-w-[1200px]" : "max-w-none",
        className,
      )}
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
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 max-w-2xl flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">{title}</h1>
        {description !== undefined && <p className="text-base text-muted">{description}</p>}
      </div>
      {actions !== undefined && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

/** A row over a list: its filters at the left, its search and switches at the right. */
export function Toolbar({ start, end }: { start?: ReactNode; end?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-wrap items-center gap-2">{start}</div>
      <div className="flex flex-wrap items-center gap-3">{end}</div>
    </div>
  );
}
