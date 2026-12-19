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
    <fieldset>
      <legend>{label}</legend>
      <div>
        {options.map((option) => {
          const on = option.value === value;
          return (
            <label
              key={option.value}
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
              />
              <span
                aria-hidden="true"
              >
                {on && <span />}
              </span>
              <span>
                <span>{option.label}</span>
                {option.description !== undefined && <span>{option.description}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
