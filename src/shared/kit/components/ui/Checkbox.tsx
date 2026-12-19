import { Check, Minus } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

interface CheckboxProps {
  checked: boolean | "mixed";
  onChange: (next: boolean) => void;
  /** What it means, beside it; for a table's row, say it to a screen reader only (`srOnly`). */
  label: ReactNode;
  srOnly?: boolean;
  disabled?: boolean;
  className?: string;
}

/** A yes or no, or "some" for a list's head (`mixed`). A real checkbox underneath. */
export function Checkbox({ checked, onChange, label, srOnly = false, disabled = false, className }: CheckboxProps) {
  const mixed = checked === "mixed";
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-2 text-sm text-fg has-disabled:cursor-not-allowed has-disabled:opacity-50", className)}>
      <input
        type="checkbox"
        checked={checked === true}
        aria-checked={mixed ? "mixed" : undefined}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-sm border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
          checked === false ? "border-line-strong bg-surface" : "border-accent bg-accent text-on-accent",
        )}
      >
        {mixed ? <Minus size={12} strokeWidth={3} /> : checked === true ? <Check size={12} strokeWidth={3} /> : null}
      </span>
      <span className={srOnly ? "sr-only" : undefined}>{label}</span>
    </label>
  );
}
