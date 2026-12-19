import type { ComponentProps, ReactNode } from "react";

import { cn } from "../../lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

const VARIANT: Record<Variant, string> = {
  // The one main action of a screen.

  // Every other action: a quiet fill that reads as a button.

  // In a row of many, or inside a card.


};

const SIZE: Record<Size, string> = {


};

export interface ButtonProps extends ComponentProps<"button"> {
  variant?: Variant;
  size?: Size;
  /** An icon before the words: a lucide icon at 15 px. */
  icon?: ReactNode;
  /** Busy: still focusable, does nothing, says so. */
  busy?: boolean;
}

/**
 * A button. One `primary` per screen; the rest `secondary` or `ghost`.
 * Busy keeps the keyboard (aria-disabled, not disabled). Takes a `ref` (React 19).
 */
export function Button({
  variant = "secondary",
  size = "md",
  icon,
  busy = false,
  children,
  onClick,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      onClick={busy ? undefined : onClick}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
