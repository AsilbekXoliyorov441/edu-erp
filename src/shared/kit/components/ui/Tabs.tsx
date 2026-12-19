import { useId, useRef, type ReactNode } from "react";

import { cn } from "../../lib/cn";

export interface Tab<T extends string> {
  value: T;
  label: ReactNode;
  count?: number;
  /** A count that needs a person: said in the danger colour. */
  loud?: boolean;
}

/**
 * The parts of one thing (an order: Umumiy / Tashriflar / Tarix), underlined,
 * each with its count. Arrows move between tabs (a real tablist). For a
 * list's filter use Segmented instead.
 */
export function Tabs<T extends string>({
  label,
  value,
  tabs,
  onChange,
  className,
}: {
  label: string;
  value: T;
  tabs: readonly Tab<T>[];
  onChange: (next: T) => void;
  className?: string;
}) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (from: number, by: number) => {
    const to = (from + by + tabs.length) % tabs.length;
    const tab = tabs[to];
    if (tab === undefined) return;
    onChange(tab.value);
    refs.current[to]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={cn("flex gap-5 border-b border-line", className)}>
      {tabs.map((tab, index) => {
        const on = tab.value === value;
        return (
          <button
            key={tab.value}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`${id}-${tab.value}`}
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            onClick={() => {
              onChange(tab.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") move(index, 1);
              else if (event.key === "ArrowLeft") move(index, -1);
            }}
            className={cn(
              "-mb-px flex h-10 items-center gap-1.5 border-b-2 text-sm font-medium transition-colors",
              on ? "border-fg text-fg" : "border-transparent text-faint hover:text-fg",
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className={cn("num text-xs", tab.loud === true && tab.count > 0 ? "font-semibold text-danger" : "text-faint")}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
