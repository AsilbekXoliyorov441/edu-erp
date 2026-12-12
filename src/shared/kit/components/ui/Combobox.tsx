import { Check, ChevronsUpDown, Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { cn } from "../../lib/cn";
import { useFloating, usePresence } from "./floating";

export interface ComboOption {
  value: string;
  label: string;
  /** A second line: a phone, a region. */
  caption?: string;
}

/** Words compared as typed: case and Uzbek apostrophes folded. */
const fold = (text: string) => text.toLocaleLowerCase().replace(/[ʻʼ‘’'`]/g, "");

/**
 * One of many, found by typing: a client, a specialist, a service. The field
 * opens a list under it; typing narrows it, arrows move, Enter picks, Escape
 * closes; the keyboard never leaves the search.
 */
export function Combobox({
  value,
  onChange,
  options,
  label,
  placeholder,
  searchPlaceholder,
  empty,
  className,
}: {
  value: string | null;
  onChange: (value: string) => void;
  options: readonly ComboOption[];
  label: string;
  placeholder: string;
  searchPlaceholder: string;
  empty: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const id = useId();
  const { present, state } = usePresence(open);
  const place = useFloating(button, panel, present, "bottom", "start");
  const chosen = options.find((option) => option.value === value);
  const found = options.filter((option) => fold(`${option.label} ${option.caption ?? ""}`).includes(fold(query)));

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(Math.max(0, options.findIndex((option) => option.value === value)));
    requestAnimationFrame(() => field.current?.focus());
    const outside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("mousedown", outside);
    return () => {
      document.removeEventListener("mousedown", outside);
    };
  }, [open, options, value]);

  const pick = (option: ComboOption | undefined) => {
    if (option === undefined) return;
    onChange(option.value);
    setOpen(false);
    button.current?.focus();
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={chosen === undefined ? label : `${label}: ${chosen.label}`}
        onClick={() => { setOpen(!open); }}
        className={cn("flex h-8 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-left text-sm transition-colors hover:border-line-strong focus-visible:border-accent", open && "border-accent", className)}
      >
        <span className={cn("min-w-0 grow truncate", chosen === undefined ? "text-faint" : "text-fg")}>{chosen?.label ?? placeholder}</span>
        <ChevronsUpDown size={14} aria-hidden="true" className="shrink-0 text-faint" />
      </button>
      {present &&
        createPortal(
          <div ref={panel} data-state={state} style={{ top: place?.top ?? -9999, left: place?.left ?? -9999, width: Math.max(button.current?.offsetWidth ?? 0, 260) }} className="ui-float fixed z-50 overflow-hidden rounded-lg border border-line-strong bg-raised shadow-pop">
            <div className="flex items-center gap-2 border-b border-line px-2.5">
              <Search size={14} aria-hidden="true" className="shrink-0 text-faint" />
              <input
                ref={field}
                role="combobox"
                aria-expanded="true"
                aria-controls={id}
                aria-activedescendant={found[active] === undefined ? undefined : `${id}-${String(active)}`}
                aria-label={label}
                placeholder={searchPlaceholder}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") { event.preventDefault(); setActive((at) => Math.min(at + 1, found.length - 1)); }
                  else if (event.key === "ArrowUp") { event.preventDefault(); setActive((at) => Math.max(at - 1, 0)); }
                  else if (event.key === "Enter") { event.preventDefault(); pick(found[active]); }
                  else if (event.key === "Escape") { event.preventDefault(); setOpen(false); button.current?.focus(); }
                }}
                className="h-9 grow bg-transparent text-sm outline-none placeholder:text-faint"
              />
            </div>
            <div id={id} role="listbox" aria-label={label} className="scrollbar-thin max-h-64 overflow-y-auto p-1">
              {found.length === 0 && <p className="px-2 py-6 text-center text-sm text-faint">{empty}</p>}
              {found.map((option, index) => (
                <div
                  key={option.value}
                  id={`${id}-${String(index)}`}
                  role="option"
                  aria-selected={option.value === value}
                  onMouseMove={() => { setActive(index); }}
                  onClick={() => { pick(option); }}
                  className={cn("flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5", index === active && "bg-control")}
                >
                  <span className="flex min-w-0 grow flex-col">
                    <span className="truncate text-sm text-fg">{option.label}</span>
                    {option.caption !== undefined && <span className="num truncate text-xs text-faint">{option.caption}</span>}
                  </span>
                  {option.value === value && <Check size={15} aria-hidden="true" className="shrink-0 text-accent" />}
                </div>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
