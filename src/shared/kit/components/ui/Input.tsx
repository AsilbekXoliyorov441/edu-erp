import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";

import { cn } from "../../lib/cn";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** An icon at the start (lucide, 15 px): a search's magnifier. */
  icon?: ReactNode;
  /** At the end: the key that focuses it (`<Kbd>/</Kbd>`), a unit. */
  end?: ReactNode;
}

/** A text field on the control fill. Labelled by a <label> or aria-label, always. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { icon, end, ...rest },
  ref,
) {
  return (
    <span
    >
      {icon !== undefined && (
        <span aria-hidden="true">
          {icon}
        </span>
      )}
      <input
        ref={ref}
        {...rest}
      />
      {end}
    </span>
  );
});
