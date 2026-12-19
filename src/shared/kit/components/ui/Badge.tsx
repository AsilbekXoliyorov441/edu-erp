import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "../../lib/cn";

export type Tone = "neutral" | "ok" | "warn" | "danger" | "info" | "accent";

const TONE: Record<Tone, string> = {
  neutral: "bg-control text-muted",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  accent: "bg-accent text-on-accent",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  /** A small icon before the words (lucide, 12 px). */
  icon?: ReactNode;
}

/**
 * A state, said in a word and its colour: "Faol", "Ishlatilmagan", "Sinov".
 * Never colour alone: the word is always there. Square-ish, not a pill.
 */
export function Badge({ tone = "neutral", icon, className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs font-medium whitespace-nowrap [&_svg]:size-3",
        TONE[tone],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </span>
  );
}

/** A count beside a label (a menu entry, a tab): round, small, tabular. */
export function Count({
  tone = "neutral",
  className,
  children,
}: {
  tone?: "neutral" | "accent" | "danger";
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "num inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-2xs font-semibold",
        tone === "accent"
          ? "bg-accent text-on-accent"
          : tone === "danger"
            ? "bg-danger text-on-accent"
            : "bg-control text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}
