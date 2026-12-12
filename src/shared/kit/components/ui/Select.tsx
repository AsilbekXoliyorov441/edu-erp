import { ChevronDown } from "lucide-react";
import { forwardRef, type SelectHTMLAttributes } from "react";

import { cn } from "../../lib/cn";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: readonly { value: string; label: string }[];
  /** The first line, meaning "none chosen" / "all". */
  placeholder?: string;
  /** A short label inside the control, before the value: "Hudud  Hammasi". */
  inlineLabel?: string;
}

/**
 * One of many: the browser's own select, dressed. The keyboard, the phone's
 * picker and a screen reader all work as the platform does. Beyond ~15
 * options with typing, use a Combobox.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { options, placeholder, inlineLabel, className, ...rest },
  ref,
) {
  return (
    <span
      className={cn(
        "relative flex h-8 items-center rounded-lg border border-line bg-surface text-sm transition-colors focus-within:border-accent hover:border-line-strong has-aria-invalid:border-danger",
        className,
      )}
    >
      {inlineLabel !== undefined && (
        <span aria-hidden="true" className="pointer-events-none pl-2.5 text-faint">
          {inlineLabel}
        </span>
      )}
      <select
        ref={ref}
        className={cn(
          "h-full min-w-0 grow cursor-pointer appearance-none bg-transparent pr-8 text-fg outline-none",
          inlineLabel === undefined ? "pl-2.5" : "pl-1.5 font-medium",
        )}
        {...rest}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown size={15} aria-hidden="true" className="pointer-events-none absolute right-2.5 text-faint" />
    </span>
  );
});
