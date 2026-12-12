import { ArrowDown, ArrowUp, ChevronsUpDown, X } from "lucide-react";
import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";

import { cn } from "../../lib/cn";
import { Checkbox } from "./Checkbox";
import { Skeleton } from "./States";

/**
 * A data table in a frame: the headings on a quiet band that sticks under
 * the top bar while the page scrolls, hairlines between rows, numbers to the
 * right in tabular figures. Real <table> elements, so a screen reader reads
 * it as one. Parts below: sortable headings, selection with a bulk bar, a
 * row's "…" menu, loading and empty rows, a footer for paging.
 *
 * For thousands of rows, virtualise the body (TanStack Virtual), keep these.
 */
export function Table({
  label,
  children,
  footer,
  bulk,
  className,
}: {
  label: string;
  children: ReactNode;
  /** Under the rows, inside the frame: pagination, a total. */
  footer?: ReactNode;
  /** Over the rows when some are selected: `<BulkBar>`. */
  bulk?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative rounded-xl border border-line bg-surface", className)}>
      {bulk}
      <div className="scrollbar-thin rounded-xl max-xl:overflow-x-auto">
        <table aria-label={label} className="w-full border-separate border-spacing-0 text-sm">
          {children}
        </table>
      </div>
      {footer !== undefined && <div className="border-t border-line px-4 py-2.5">{footer}</div>}
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr>{children}</tr>
    </thead>
  );
}

export type SortDirection = "asc" | "desc";

/**
 * A column's heading. With `onSort` it is a button that sorts by it; the
 * arrow and `aria-sort` say which way it is sorted now.
 */
export function Th({
  icon,
  align = "start",
  sort,
  onSort,
  width,
  children,
  className,
  ...rest
}: Omit<ThHTMLAttributes<HTMLTableCellElement>, "align"> & {
  icon?: ReactNode;
  align?: "start" | "end";
  /** How the table is sorted by this column now; null when by another. */
  sort?: SortDirection | null;
  onSort?: () => void;
  /** A fixed width (`w-32`); the column without one takes the rest. */
  width?: string;
}) {
  const content = (
    <span className={cn("inline-flex items-center gap-1.5 [&_svg]:size-3.5", align === "end" && "flex-row-reverse")}>
      {icon}
      {children}
      {onSort !== undefined &&
        (sort === "asc" ? (
          <ArrowUp aria-hidden="true" className="text-fg" />
        ) : sort === "desc" ? (
          <ArrowDown aria-hidden="true" className="text-fg" />
        ) : (
          <ChevronsUpDown aria-hidden="true" className="opacity-0 transition-opacity group-hover/th:opacity-100" />
        ))}
    </span>
  );
  return (
    <th
      scope="col"
      aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined}
      className={cn(
        "group/th z-10 xl:sticky xl:top-14 h-9 border-b border-line bg-raised px-3 text-xs font-medium whitespace-nowrap text-faint first:rounded-tl-xl last:rounded-tr-xl",
        align === "end" ? "text-right" : "text-left",
        width,
        className,
      )}
      {...rest}
    >
      {onSort === undefined ? (
        content
      ) : (
        <button type="button" onClick={onSort} className={cn("-mx-1 rounded-sm px-1 transition-colors hover:text-fg", sort != null && "text-fg")}>
          {content}
        </button>
      )}
    </th>
  );
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="[&>tr:last-child>td]:border-b-0">{children}</tbody>;
}

/**
 * A row. With `onOpen` the whole row opens its thing (give a real link in
 * its first cell too). `selected` tints it. Its "…" (`<RowActions>`) shows
 * on hover and on focus.
 */
export function Tr({
  onOpen,
  selected = false,
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLTableRowElement> & { onOpen?: () => void; selected?: boolean }) {
  return (
    <tr
      onClick={(event) => {
        // A press on a control inside the row is that control's own.
        // A click from a portalled dialog bubbles through React, not through the row's DOM.
        if (!event.currentTarget.contains(event.target as Node)) return;
        if ((event.target as HTMLElement).closest("button, a, input, label, [role=menu]") !== null) return;
        onOpen?.();
      }}
      aria-selected={selected || undefined}
      className={cn(
        "group/row transition-colors",
        onOpen !== undefined && "cursor-pointer",
        selected ? "bg-accent-soft" : onOpen !== undefined && "hover:bg-raised/60",
        className,
      )}
      {...rest}
    >
      {children}
    </tr>
  );
}

export function Td({
  align = "start",
  children,
  className,
  ...rest
}: Omit<TdHTMLAttributes<HTMLTableCellElement>, "align"> & { align?: "start" | "end" }) {
  return (
    <td className={cn("h-13 border-b border-line px-3 align-middle", align === "end" && "num text-right", className)} {...rest}>
      {children}
    </td>
  );
}

/** The selection column's heading: all, none, or some (`mixed`). */
export function SelectAllTh({ checked, onChange, label }: { checked: boolean | "mixed"; onChange: (all: boolean) => void; label: string }) {
  return (
    <th scope="col" className="z-10 xl:sticky xl:top-14 w-10 border-b border-line bg-raised pl-4 first:rounded-tl-xl">
      <Checkbox checked={checked} onChange={onChange} label={label} srOnly />
    </th>
  );
}

/** A row's selection box. */
export function SelectTd({ checked, onChange, label }: { checked: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <td className="w-10 border-b border-line pl-4 align-middle">
      <Checkbox checked={checked} onChange={onChange} label={label} srOnly />
    </td>
  );
}

/** The last cell: what can be done to the row, behind one "…" that shows on hover or focus. */
export function RowActions({ children }: { children: ReactNode }) {
  return (
    <td className="w-12 border-b border-line pr-2 text-right align-middle">
      <span className="inline-flex opacity-0 transition-opacity group-hover/row:opacity-100 focus-within:opacity-100 has-[[aria-expanded=true]]:opacity-100">
        {children}
      </span>
    </td>
  );
}

/** Over the rows while some are selected: how many, what can be done to them all, and a way out. */
export function BulkBar({ count, said, children, onClear, clearLabel }: { count: number; said: string; children: ReactNode; onClear: () => void; clearLabel: string }) {
  if (count === 0) return null;
  return (
    <div role="region" aria-label={said} className="absolute inset-x-0 top-0 z-20 flex h-9 items-center gap-3 rounded-t-xl border-b border-accent/40 bg-accent-soft px-4 text-sm">
      <button type="button" onClick={onClear} aria-label={clearLabel} className="-ml-1 flex size-6 items-center justify-center rounded-md text-accent hover:bg-surface/40">
        <X size={14} aria-hidden="true" />
      </button>
      <span className="num font-semibold text-accent">{said}</span>
      <span aria-hidden="true" className="h-4 w-px bg-accent/30" />
      <div className="flex items-center gap-1">{children}</div>
    </div>
  );
}

/** Rows of grey while the page loads: the same height, so nothing jumps. */
export function SkeletonRows({ rows = 5, columns }: { rows?: number; columns: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, row) => (
        <tr key={row} aria-hidden="true">
          {Array.from({ length: columns }, (_, column) => (
            <td key={column} className="h-13 border-b border-line px-3">
              <Skeleton className={cn("h-3.5", column === 0 ? "w-40" : "w-20")} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** One row across the table when nothing is in it: an EmptyState or an ErrorState. */
export function EmptyRow({ columns, children }: { columns: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={columns}>{children}</td>
    </tr>
  );
}

/** A person in a cell: their initials, the name, and a line under it (a phone). */
export function PersonCell({
  name,
  caption,
  tag,
  avatar,
}: {
  name: string;
  caption?: ReactNode;
  /** A badge after the name: "Sinov". */
  tag?: ReactNode;
  avatar: ReactNode;
}) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      {avatar}
      <span className="flex min-w-0 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium text-fg">{name}</span>
          {tag}
        </span>
        {caption !== undefined && <span className="num truncate text-xs text-faint">{caption}</span>}
      </span>
    </span>
  );
}

/**
 * The head of a group of rows: a dot in the group's colour, its name, how
 * many it holds, and the way to all of them at the right.
 */
export function GroupBar({
  tone = "accent",
  title,
  count,
  action,
}: {
  tone?: "accent" | "ok" | "warn" | "danger";
  title: string;
  count?: number;
  action?: ReactNode;
}) {
  const dot = { accent: "bg-accent", ok: "bg-ok", warn: "bg-warn", danger: "bg-danger" }[tone];
  return (
    <div className="flex h-10 items-center justify-between gap-3 px-1">
      <span className="flex items-center gap-2 text-sm font-semibold">
        <span aria-hidden="true" className={cn("size-2 rounded-full", dot)} />
        {title}
        {count !== undefined && <span className="num rounded-sm bg-control px-1.5 text-2xs font-semibold text-faint">{count}</span>}
      </span>
      {action}
    </div>
  );
}
