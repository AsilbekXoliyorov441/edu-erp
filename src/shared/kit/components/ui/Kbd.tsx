import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

/** A key, as it is pressed: `Ctrl`, `K`, `esc`, `↵`. */
export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-sm border border-line-strong bg-raised px-1 font-sans text-2xs font-medium text-faint",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
