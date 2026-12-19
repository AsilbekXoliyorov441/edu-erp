import { cn } from "../../lib/cn";

/** Working: for a wait under a second or two in a small place (a button, a cell). Longer waits get a Skeleton. */
export function Spinner({ label, size = 16 }: { label: string; size?: number; className?: string }) {
  return (
    <span role="status" aria-label={label}>
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.25" />
        <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}
