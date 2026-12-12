import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "../../lib/cn";

/**
 * Copies a value (an order number, a phone) in one press and says so for a
 * moment, in the icon and to a screen reader. Sits beside the value it copies.
 */
export function CopyButton({ value, label, copied, className }: { value: string; label: string; copied: string; className?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => {
      setDone(false);
    }, 1500);
    return () => {
      window.clearTimeout(timer);
    };
  }, [done]);
  return (
    <button
      type="button"
      aria-label={done ? copied : label}
      title={done ? copied : label}
      onClick={(event) => {
        event.stopPropagation();
        void navigator.clipboard.writeText(value).then(() => {
          setDone(true);
        });
      }}
      className={cn("inline-flex size-6 shrink-0 items-center justify-center rounded-md transition-colors", done ? "text-ok" : "text-faint hover:bg-raised hover:text-fg", className)}
    >
      {done ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
      <span aria-live="polite" className="sr-only">
        {done ? copied : ""}
      </span>
    </button>
  );
}
