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
  className,
}: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("inline-flex w-fit max-w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-raised p-0.5 [scrollbar-width:none]", className)}
    >
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => {
              onChange(option.value);
            }}
            className={cn(
              "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors duration-150 [&_svg]:size-[15px]",
              size === "sm" ? "h-6 min-w-6 px-1.5 text-xs" : "h-7 px-3 text-sm",
              on ? "bg-surface text-brand-deep shadow-[0_1px_2px_rgb(15_27_51/0.12)]" : "text-faint hover:text-fg",
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span
                className={cn(
                  "num rounded-sm px-1 text-2xs font-semibold",
                  on ? "bg-raised text-muted" : "bg-control text-faint",
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
