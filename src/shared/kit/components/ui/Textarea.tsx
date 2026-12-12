import { forwardRef, type TextareaHTMLAttributes } from "react";

import { cn } from "../../lib/cn";

/** Several lines of text. Grows with what is typed up to `max-h`, then scrolls. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, rows = 3, ...rest }, ref) {
    return (
      <textarea
        ref={ref}
        rows={rows}
        className={cn(
          "field-sizing-content max-h-60 min-h-20 w-full resize-y rounded-lg border border-line bg-surface px-2.5 py-2 text-sm text-fg outline-none transition-colors placeholder:text-faint hover:border-line-strong focus:border-accent aria-invalid:border-danger",
          className,
        )}
        {...rest}
      />
    );
  },
);
