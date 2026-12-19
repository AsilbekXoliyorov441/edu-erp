import { Check, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { cn } from "../../lib/cn";
import { useFloating, usePresence } from "./floating";

export interface MultiOption {
  value: string;
  label: string;
}

const fold = (text: string) => text.toLocaleLowerCase().replace(/[ʻʼ‘’'`]/g, "");

/**
 * Several of many, as tags in the field: the areas a staff member serves,
 * the professions a specialist has. Typing narrows the list; Enter adds or
 * takes away the one marked; Backspace in an empty field takes the last tag
 * away; each tag has its own ×.
 */
export function MultiSelect({
  value,
  onChange,
  options,
  label,
  placeholder,
  empty,
  removeLabel,
  className,
}: {
  value: readonly string[];
  onChange: (next: string[]) => void;
  options: readonly MultiOption[];
  label: string;
  placeholder: string;
  empty: string;
  /** `(name) => "Olib tashlash: name"` for each tag's ×. */
  removeLabel: (name: string) => string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const { present, state } = usePresence(open);
  const place = useFloating(box, panel, present, "bottom", "start");
  const found = options.filter((option) => fold(option.label).includes(fold(query)));
  const name = (v: string) => options.find((option) => option.value === v)?.label ?? v;

  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !box.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("mousedown", outside);
    return () => {
      document.removeEventListener("mousedown", outside);
    };
  }, [open]);

  const flip = (v: string) => {
    onChange(value.includes(v) ? value.filter((each) => each !== v) : [...value, v]);
    setQuery("");
    field.current?.focus();
  };

  return (
    <>
      <div
        ref={box}
        onClick={() => {
          field.current?.focus();
          setOpen(true);
        }}
        className={cn(
          "flex min-h-8 cursor-text flex-wrap items-center gap-1 rounded-lg border border-line bg-surface px-1.5 py-1 text-sm transition-colors focus-within:border-accent hover:border-line-strong",
          className,
        )}
      >
        {value.map((v) => (
          <span key={v} className="inline-flex h-6 items-center gap-1 rounded-md bg-control pr-1 pl-2 text-xs font-medium text-fg">
            {name(v)}
            <button
              type="button"
              aria-label={removeLabel(name(v))}
              onClick={(event) => {
                event.stopPropagation();
                flip(v);
              }}
              className="flex size-4 items-center justify-center rounded-sm text-faint hover:bg-line-strong hover:text-fg"
            >
              <X size={11} aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          ref={field}
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-controls={id}
          aria-activedescendant={open && found[active] !== undefined ? `${id}-${String(active)}` : undefined}
          value={query}
          placeholder={value.length === 0 ? placeholder : undefined}
          onFocus={() => {
            setOpen(true);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); setActive((at) => Math.min(at + 1, found.length - 1)); }
            else if (event.key === "ArrowUp") { event.preventDefault(); setActive((at) => Math.max(at - 1, 0)); }
            else if (event.key === "Enter") { event.preventDefault(); const option = found[active]; if (option !== undefined) flip(option.value); }
            else if (event.key === "Escape") { setOpen(false); }
            else if (event.key === "Backspace" && query === "" && value.length > 0) { onChange(value.slice(0, -1)); }
          }}
          className="h-6 w-20 min-w-0 grow bg-transparent px-1 text-fg outline-none placeholder:text-faint"
        />
      </div>
      {present &&
        createPortal(
          <div ref={panel} data-state={state} style={{ top: place?.top ?? -9999, left: place?.left ?? -9999, width: box.current?.offsetWidth }} className="ui-float fixed z-50 overflow-hidden rounded-lg border border-line-strong bg-raised p-1 shadow-pop">
            <div id={id} role="listbox" aria-multiselectable="true" aria-label={label} className="scrollbar-thin max-h-60 overflow-y-auto">
              {found.length === 0 && <p className="px-2 py-5 text-center text-sm text-faint">{empty}</p>}
              {found.map((option, index) => {
                const on = value.includes(option.value);
                return (
                  <div
                    key={option.value}
                    id={`${id}-${String(index)}`}
                    role="option"
                    aria-selected={on}
                    onMouseDown={(event) => { event.preventDefault(); }}
                    onMouseMove={() => { setActive(index); }}
                    onClick={() => { flip(option.value); }}
                    className={cn("flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm", index === active && "bg-control")}
                  >
                    <span aria-hidden="true" className={cn("flex size-4 items-center justify-center rounded-sm border", on ? "border-accent bg-accent text-on-accent" : "border-line-strong")}>
                      {on && <Check size={11} strokeWidth={3} />}
                    </span>
                    {option.label}
                  </div>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
