import { cn } from "../../lib/cn";

/** How far something has got, 0-100: a file sending, a course of visits done. Named for a screen reader. */
export function Progress({
  value,
  label,
  tone = "accent",
  size = "md",
  className,
}: {
  value: number;
  label: string;
  tone?: "accent" | "ok" | "warn" | "danger";
  size?: "sm" | "md";
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const fill = { accent: "bg-accent", ok: "bg-ok", warn: "bg-warn", danger: "bg-danger" }[tone];
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={cn("w-full overflow-hidden rounded-full bg-control", size === "sm" ? "h-1" : "h-1.5", className)}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-300", fill)} style={{ width: `${String(clamped)}%` }} />
    </div>
  );
}
