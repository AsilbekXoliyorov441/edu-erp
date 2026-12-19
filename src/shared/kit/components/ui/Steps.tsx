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
    <nav aria-label={label}>
      <ol>
        {steps.map((step, index) => {
          const done = index < current;
          const here = index === current;
          const mark = (
            <>
              <span
                aria-hidden="true"
              >
                {done ? <Check size={13} strokeWidth={3} /> : index + 1}
              </span>
              <span>{step.label}</span>
            </>
          );
          return (
            <li key={step.id} aria-current={here ? "step" : undefined}>
              {done && onStep !== undefined ? (
                <button type="button" onClick={() => { onStep(index); }}>
                  {mark}
                </button>
              ) : (
                <span>{mark}</span>
              )}
              {index < steps.length - 1 && <span aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
