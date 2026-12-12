import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

/**
 * Parts that fold: a long settings page, the rules of a price list. The
 * browser's own <details>: the keyboard, a screen reader and find-in-page
 * all work; `exclusive` keeps one open at a time.
 */
export function Accordion({
  items,
  exclusive = false,
  className,
}: {
  items: readonly { id: string; title: string; hint?: ReactNode; content: ReactNode; open?: boolean }[];
  exclusive?: boolean;
  className?: string;
}) {
  const group = exclusive ? "accordion" : undefined;
  return (
    <div className={cn("divide-y divide-line rounded-xl border border-line bg-surface", className)}>
      {items.map((item) => (
        <details key={item.id} name={group} open={item.open} className="ui-fold group">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
            <span className="flex min-w-0 grow flex-col gap-0.5">
              <span className="text-sm font-medium">{item.title}</span>
              {item.hint !== undefined && <span className="text-xs text-faint">{item.hint}</span>}
            </span>
            <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-faint transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <div className="px-4 pb-4 text-sm text-muted">{item.content}</div>
        </details>
      ))}
    </div>
  );
}
