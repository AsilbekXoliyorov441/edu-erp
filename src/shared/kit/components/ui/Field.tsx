import { useId, type ReactElement, type ReactNode } from "react";
import { cloneElement } from "react";

import { cn } from "../../lib/cn";

interface FieldProps {
  label: string;
  /** Under the control, quiet: what to type, a format. Replaced by the error when there is one. */
  hint?: ReactNode;
  error?: string | undefined;
  /** Required: said with a mark after the label, and to a screen reader. */
  required?: boolean;
  /** The control: an <Input>, <Textarea>, <Select>. Its id and aria are set here. */
  children: ReactElement<Record<string, unknown>>;
  className?: string;
}

/**
 * A form field: the label over the control, and under it the hint or the
 * error, tied to the control by id so a screen reader says them with it.
 */
export function Field({ label, hint, error, required = false, children }: FieldProps) {
  const id = useId();
  const note = `${id}-note`;
  const said = error ?? hint;
  return (
    <div>
      <label htmlFor={id}>
        {label}
        {required && (
          <span aria-hidden="true">
            *
          </span>
        )}
      </label>
      {cloneElement(children, {
        id,
        "aria-invalid": error === undefined ? undefined : true,
        "aria-required": required || undefined,
        "aria-describedby": said === undefined ? undefined : note,
      })}
      {said !== undefined && (
        <p id={note}>
          {said}
        </p>
      )}
    </div>
  );
}
