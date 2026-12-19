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
  { options, placeholder, inlineLabel, ...rest },
  ref,
) {
  return (
    <span
    >
      {inlineLabel !== undefined && (
        <span aria-hidden="true">
          {inlineLabel}
        </span>
      )}
      <select
        ref={ref}
        {...rest}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown size={15} aria-hidden="true" />
    </span>
  );
});
