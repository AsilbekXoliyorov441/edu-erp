import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "../../lib/cn";

export type Tone = "neutral" | "ok" | "warn" | "danger" | "info" | "accent";

const TONE: Record<Tone, string> = {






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
export function Badge({ tone = "neutral", icon, children, ...rest }: BadgeProps) {
  return (
    <span className={"pill pill-" + tone}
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
  children,
}: {
  tone?: "neutral" | "accent" | "danger";
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={"count count-" + tone}>
      {children}
    </span>
  );
}
