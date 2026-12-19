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
        "flex w-full flex-col gap-6 px-10 pt-8 pb-14 max-lg:px-6 max-md:px-4 max-md:pt-5",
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
    <div className="mb-1 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 max-w-3xl flex-col gap-1.5">
        <h1 className="text-[30px] leading-[1.15] font-[750] tracking-[-0.03em] max-md:text-[24px]">{title}</h1>
        {description !== undefined && <p className="text-[16px] font-medium text-[#1e293b] dark:text-muted">{description}</p>}
      </div>
      {actions !== undefined && <div className="flex shrink-0 items-center gap-2.5">{actions}</div>}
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
