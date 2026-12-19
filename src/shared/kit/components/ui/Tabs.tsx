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
    <div role="tablist" aria-label={label}>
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
          >
            {tab.label}
            {tab.count !== undefined && (
              <span>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
