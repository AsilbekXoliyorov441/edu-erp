import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "../../lib/cn";
import { Select } from "./Select";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize?: (size: number) => void;
  sizes?: readonly number[];
  words: {
    /** `{from}–{to} / {total}` filled in by the caller's i18n. */
    range: (from: number, to: number, total: number) => string;
    perPage: string;
    previous: string;
    next: string;
    page: (page: number) => string;
  };
}

/** Which pages are shown: the first, the last, and two each side of the current, gaps as null. */
function pagesAround(page: number, last: number): (number | null)[] {
  const shown = new Set([1, last, page - 1, page, page + 1].filter((at) => at >= 1 && at <= last));
  const sorted = [...shown].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  for (const at of sorted) {
    const before = out.at(-1);
    if (typeof before === "number" && at - before > 1) out.push(null);
    out.push(at);
  }
  return out;
}

/** Under a list: where it is (`26–50 / 312`), rows a page, and the pages. */
export function Pagination({ page, pageSize, total, onPage, onPageSize, sizes = [25, 50, 100], words }: PaginationProps) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const button = "flex size-8 items-center justify-center rounded-lg text-sm transition-colors disabled:pointer-events-none disabled:opacity-40";
  return (
    <nav aria-label={words.page(page)} className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="num text-faint">{words.range(from, to, total)}</span>
      <div className="flex flex-wrap items-center gap-3">
        {onPageSize !== undefined && (
          <Select
            inlineLabel={words.perPage}
            aria-label={words.perPage}
            value={String(pageSize)}
            onChange={(event) => {
              onPageSize(Number(event.target.value));
            }}
            options={sizes.map((size) => ({ value: String(size), label: String(size) }))}
            className="w-auto"
          />
        )}
        <div className="flex items-center gap-1">
          <button type="button" aria-label={words.previous} disabled={page <= 1} onClick={() => { onPage(page - 1); }} className={cn(button, "text-faint hover:bg-raised hover:text-fg")}>
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          {pagesAround(page, last).map((at, index) =>
            at === null ? (
              <span key={`gap-${String(index)}`} aria-hidden="true" className="w-6 text-center text-faint">
                …
              </span>
            ) : (
              <button
                key={at}
                type="button"
                aria-label={words.page(at)}
                aria-current={at === page ? "page" : undefined}
                onClick={() => {
                  onPage(at);
                }}
                className={cn(button, "num min-w-8 px-1", at === page ? "bg-control font-semibold text-fg" : "text-muted hover:bg-raised hover:text-fg")}
              >
                {at}
              </button>
            ),
          )}
          <button type="button" aria-label={words.next} disabled={page >= last} onClick={() => { onPage(page + 1); }} className={cn(button, "text-faint hover:bg-raised hover:text-fg")}>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </nav>
  );
}
