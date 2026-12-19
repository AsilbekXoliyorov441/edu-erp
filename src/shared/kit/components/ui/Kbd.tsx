import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

/** A key, as it is pressed: `Ctrl`, `K`, `esc`, `↵`. */
export function Kbd({ children }: { children: ReactNode; className?: string }) {
  return (
    <kbd className="kbd"
    >
      {children}
    </kbd>
  );
}
