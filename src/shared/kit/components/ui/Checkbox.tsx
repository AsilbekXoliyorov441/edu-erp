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
export function Checkbox({ checked, onChange, label, srOnly = false, disabled = false }: CheckboxProps) {
  const mixed = checked === "mixed";
  return (
    <label>
      <input
        type="checkbox"
        checked={checked === true}
        aria-checked={mixed ? "mixed" : undefined}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
      />
      <span
        aria-hidden="true"
      >
        {mixed ? <Minus size={12} strokeWidth={3} /> : checked === true ? <Check size={12} strokeWidth={3} /> : null}
      </span>
      <span>{label}</span>
    </label>
  );
}
