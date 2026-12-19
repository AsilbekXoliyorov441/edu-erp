import { cn } from "../../lib/cn";

/** How far something has got, 0-100: a file sending, a course of visits done. Named for a screen reader. */
export function Progress({
  value,
  label,
  tone = "accent",
  size = "md",
  }: {
  value: number;
  label: string;
  tone?: "accent" | "ok" | "warn" | "danger";
  size?: "sm" | "md";
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
    >
      <div  style={{ width: `${String(clamped)}%` }} />
    </div>
  );
}
