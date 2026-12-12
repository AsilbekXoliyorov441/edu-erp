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
  { icon, end, className, ...rest },
  ref,
) {
  return (
    <span
      className={cn(
        "flex h-8 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-sm transition-colors focus-within:border-accent hover:border-line-strong",
        className,
      )}
    >
      {icon !== undefined && (
        <span aria-hidden="true" className="shrink-0 text-faint [&_svg]:size-[15px]">
          {icon}
        </span>
      )}
      <input
        ref={ref}
        className="h-full min-w-0 grow bg-transparent text-fg outline-none placeholder:text-faint"
        {...rest}
      />
      {end}
    </span>
  );
});
