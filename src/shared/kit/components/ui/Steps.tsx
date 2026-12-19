import { Check } from "lucide-react";

import { cn } from "../../lib/cn";

/**
 * Where a person is in a task of several steps (a new order on the phone:
 * client, address, services, time, check). Done steps can be gone back to.
 */
export function Steps({
  steps,
  current,
  onStep,
  label,
  className,
}: {
  steps: readonly { id: string; label: string }[];
  /** The index of the step on the screen. */
  current: number;
  /** Going back to a done step; left out, the steps only say where one is. */
  onStep?: (index: number) => void;
  label: string;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={className}>
      <ol className="flex items-center gap-2">
        {steps.map((step, index) => {
          const done = index < current;
          const here = index === current;
          const mark = (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  "num flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  done ? "bg-accent text-on-accent" : here ? "border-2 border-accent text-accent" : "border border-line-strong text-faint",
                )}
              >
                {done ? <Check size={13} strokeWidth={3} /> : index + 1}
              </span>
              <span className={cn("text-sm whitespace-nowrap max-md:sr-only", here ? "font-semibold text-fg" : done ? "text-muted" : "text-faint")}>{step.label}</span>
            </>
          );
          return (
            <li key={step.id} aria-current={here ? "step" : undefined} className="flex min-w-0 items-center gap-2">
              {done && onStep !== undefined ? (
                <button type="button" onClick={() => { onStep(index); }} className="flex items-center gap-2 rounded-md transition-opacity hover:opacity-80">
                  {mark}
                </button>
              ) : (
                <span className="flex items-center gap-2">{mark}</span>
              )}
              {index < steps.length - 1 && <span aria-hidden="true" className={cn("h-px w-8 shrink-0 sm:w-12", done ? "bg-accent" : "bg-line-strong")} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
