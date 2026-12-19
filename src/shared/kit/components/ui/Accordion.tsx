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
  }: {
  items: readonly { id: string; title: string; hint?: ReactNode; content: ReactNode; open?: boolean }[];
  exclusive?: boolean;
  className?: string;
}) {
  const group = exclusive ? "accordion" : undefined;
  return (
    <div>
      {items.map((item) => (
        <details key={item.id} name={group} open={item.open}>
          <summary>
            <span>
              <span>{item.title}</span>
              {item.hint !== undefined && <span>{item.hint}</span>}
            </span>
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div>{item.content}</div>
        </details>
      ))}
    </div>
  );
}
