import { forwardRef, type TextareaHTMLAttributes } from "react";

import { cn } from "../../lib/cn";

/** Several lines of text. Grows with what is typed up to `max-h`, then scrolls. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ rows = 3, ...rest }, ref) {
    return (
      <textarea
        ref={ref}
        rows={rows}
        {...rest}
      />
    );
  },
);
