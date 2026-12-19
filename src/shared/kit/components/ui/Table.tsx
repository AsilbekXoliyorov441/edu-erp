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
    <div className="table-frame">
      {bulk}
      <div className="table-scroll">
        <table className="table" aria-label={label}>
          {children}
        </table>
      </div>
      {footer !== undefined && <div className="table-foot">{footer}</div>}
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
    <span>
      {icon}
      {children}
      {onSort !== undefined &&
        (sort === "asc" ? (
          <ArrowUp aria-hidden="true" />
        ) : sort === "desc" ? (
          <ArrowDown aria-hidden="true" />
        ) : (
          <ChevronsUpDown aria-hidden="true" />
        ))}
    </span>
  );
  return (
    <th
      scope="col"
      aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined}
      {...rest}
    >
      {onSort === undefined ? (
        content
      ) : (
        <button type="button" onClick={onSort}>
          {content}
        </button>
      )}
    </th>
  );
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody>{children}</tbody>;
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
      {...rest}
    >
      {children}
    </tr>
  );
}

export function Td({
  align = "start",
  children,
  ...rest
}: Omit<TdHTMLAttributes<HTMLTableCellElement>, "align"> & { align?: "start" | "end" }) {
  return (
    <td  {...rest}>
      {children}
    </td>
  );
}

/** The selection column's heading: all, none, or some (`mixed`). */
export function SelectAllTh({ checked, onChange, label }: { checked: boolean | "mixed"; onChange: (all: boolean) => void; label: string }) {
  return (
    <th scope="col">
      <Checkbox checked={checked} onChange={onChange} label={label} srOnly />
    </th>
  );
}

/** A row's selection box. */
export function SelectTd({ checked, onChange, label }: { checked: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <td>
      <Checkbox checked={checked} onChange={onChange} label={label} srOnly />
    </td>
  );
}

/** The last cell: what can be done to the row, behind one "…" that shows on hover or focus. */
export function RowActions({ children }: { children: ReactNode }) {
  return (
    <td>
      <span>
        {children}
      </span>
    </td>
  );
}

/** Over the rows while some are selected: how many, what can be done to them all, and a way out. */
export function BulkBar({ count, said, children, onClear, clearLabel }: { count: number; said: string; children: ReactNode; onClear: () => void; clearLabel: string }) {
  if (count === 0) return null;
  return (
    <div role="region" aria-label={said}>
      <button type="button" onClick={onClear} aria-label={clearLabel}>
        <X size={14} aria-hidden="true" />
      </button>
      <span>{said}</span>
      <span aria-hidden="true" />
      <div>{children}</div>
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
            <td key={column}>
              <Skeleton />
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
    <span>
      {avatar}
      <span>
        <span>
          <span>{name}</span>
          {tag}
        </span>
        {caption !== undefined && <span>{caption}</span>}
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
  return (
    <div>
      <span>
        <span aria-hidden="true" />
        {title}
        {count !== undefined && <span>{count}</span>}
      </span>
      {action}
    </div>
  );
}
