import { useId, type ReactNode } from "react";

import { cn } from "../../lib/cn";

export interface RadioOption<T extends string> {
  value: T;
  label: string;
  /** A line under it: what choosing it means. */
  description?: ReactNode;
  disabled?: boolean;
}

/**
 * One of a few, each explained: a payment method, who pays the discount.
 * `cards` lays them out as boxes to press (for 2-4 options with a line each).
 * Real radios: arrows move between them, as the platform does.
 */
export function RadioGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  variant = "list",
  className,
}: {
  label: string;
  value: T | null;
  options: readonly RadioOption<T>[];
  onChange: (next: T) => void;
  variant?: "list" | "cards";
  className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={cn("flex min-w-0 flex-col gap-2", className)}>
      <legend className="mb-1.5 text-sm font-medium">{label}</legend>
      <div className={cn(variant === "cards" ? "grid gap-2 sm:grid-cols-2" : "flex flex-col gap-2.5")}>
        {options.map((option) => {
          const on = option.value === value;
          return (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer items-start gap-2.5 has-disabled:cursor-not-allowed has-disabled:opacity-50",
                variant === "cards" && "rounded-lg border px-3 py-2.5 transition-colors",
                variant === "cards" && (on ? "border-accent bg-accent-soft" : "border-line hover:border-line-strong"),
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={on}
                disabled={option.disabled}
                onChange={() => {
                  onChange(option.value);
                }}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
                  on ? "border-accent" : "border-line-strong",
                )}
              >
                {on && <span className="size-2 rounded-full bg-accent" />}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm text-fg">{option.label}</span>
                {option.description !== undefined && <span className="text-xs text-faint">{option.description}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
