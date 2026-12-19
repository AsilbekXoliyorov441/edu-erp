import type { ComponentProps, ReactNode } from "react";

import { cn } from "../../lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

const VARIANT: Record<Variant, string> = {
  // The one main action of a screen.
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  // Every other action: a quiet fill that reads as a button.
  secondary: "bg-control text-fg hover:bg-line-strong",
  // In a row of many, or inside a card.
  ghost: "text-muted hover:bg-raised hover:text-fg",
  danger: "bg-danger-soft text-danger hover:bg-danger hover:text-on-accent",
};

const SIZE: Record<Size, string> = {
  sm: "h-7 gap-1.5 px-2.5 text-xs",
  md: "h-8 gap-2 px-3 text-sm",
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
  className,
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
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg font-medium whitespace-nowrap transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 aria-disabled:opacity-70 [&_svg]:size-[15px] [&_svg]:shrink-0",
        VARIANT[variant],
        SIZE[size],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
