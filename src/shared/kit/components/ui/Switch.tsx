import { cn } from "../../lib/cn";

interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** What it switches, said beside it. */
  label: string;
  className?: string;
}

/** On or off, with its words beside it. A real checkbox underneath, role="switch". */
export function Switch({ checked, onChange, label, className }: SwitchProps) {
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-2 text-sm text-muted", className)}>
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative h-[18px] w-8 rounded-full bg-control transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent after:absolute after:top-[3px] after:left-[3px] after:size-3 after:rounded-full after:bg-faint after:transition-transform peer-checked:after:translate-x-3.5 peer-checked:after:bg-on-accent"
      />
    </label>
  );
}
