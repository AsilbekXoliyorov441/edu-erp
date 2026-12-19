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
      className={cn("inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-raised p-1 [scrollbar-width:none]", className)}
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
              "inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] font-semibold whitespace-nowrap transition-colors duration-150 [&_svg]:size-[15px]",
              size === "sm" ? "h-7 min-w-7 px-2 text-[13px] rounded-lg" : "h-9 px-3.5 text-[14.5px]",
              on ? "bg-surface text-fg shadow-[0_1px_3px_rgb(16_24_40/.06),0_1px_2px_rgb(16_24_40/.04)]" : "text-[#1e293b] hover:text-fg dark:text-muted",
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span
                className={cn(
                  "num rounded-full px-1.5 text-[12px] font-semibold",
                  on ? "bg-accent-soft text-accent" : "bg-control text-muted",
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
