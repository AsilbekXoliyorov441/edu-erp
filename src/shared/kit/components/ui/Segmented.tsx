import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  /** How many the choice holds, said after its name. */
  count?: number;
}

interface SegmentedProps<T extends string> {
  /** What the choice is about, for a screen reader. */
  label: string;
  value: T;
  options: readonly SegmentOption<T>[];
  onChange: (next: T) => void;
  size?: "sm" | "md";
  className?: string;
}

/**
 * One of a few, side by side: a list's filter ("Hammasi 1411 / Shaxsiy hujjat
 * 1050"), the theme, the language. The chosen one is lifted; each says its
 * count.
 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  size = "md",
  }: SegmentedProps<T>) {
  return (
    <div className={"segmented segmented-" + size}
      role="group"
      aria-label={label}
    >
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button className="seg-btn"
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => {
              onChange(option.value);
            }}
          >
            {option.label}
            {option.count !== undefined && (
              <span className="seg-count">
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
