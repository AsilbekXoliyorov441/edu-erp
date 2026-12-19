import { cn } from "../../lib/cn";

interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** What it switches, said beside it. */
  label: string;
  className?: string;
}

/** On or off, with its words beside it. A real checkbox underneath, role="switch". */
export function Switch({ checked, onChange, label }: SwitchProps) {
  return (
    <label>
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
      />
      <span
        aria-hidden="true"
      />
    </label>
  );
}
