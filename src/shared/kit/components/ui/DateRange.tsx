import { CalendarDays, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { cn } from "../../lib/cn";
import { addDays, Calendar, today, type CalendarWords, type Day } from "./Calendar";
import { useFloating, usePresence } from "./floating";

export interface DateWords extends CalendarWords {
  /** What the field says with nothing chosen. */
  placeholder: string;
  clear: string;
  /** How a day is written in the field: `27-okt 2026`. */
  format: (day: Day) => string;
}

/** The field both pickers share: the whole of it opens the calendar, not only an icon. */
function Trigger({
  label,
  text,
  open,
  onOpen,
  onClear,
  clear,
  controls,
  triggerRef,
  className,
}: {
  label: string;
  text: string | null;
  open: boolean;
  onOpen: () => void;
  onClear: (() => void) | undefined;
  clear: string;
  controls: string;
  triggerRef: React.Ref<HTMLButtonElement>;
  className: string | undefined;
}) {
  return (
    <span className={cn("relative flex h-8 items-center rounded-lg border border-line bg-surface text-sm transition-colors hover:border-line-strong has-focus-visible:border-accent", open && "border-accent", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={text === null ? label : `${label}: ${text}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={controls}
        onClick={onOpen}
        className="flex h-full min-w-0 grow items-center gap-2 rounded-lg px-2.5 text-left outline-none"
      >
        <CalendarDays size={15} aria-hidden="true" className="shrink-0 text-faint" />
        <span className={cn("num truncate", text === null ? "text-faint" : "text-fg")}>{text ?? label}</span>
      </button>
      {onClear !== undefined && text !== null && (
        <button type="button" onClick={onClear} aria-label={clear} className="mr-1 flex size-6 shrink-0 items-center justify-center rounded-md text-faint hover:bg-control hover:text-fg">
          <X size={13} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}

/** The panel under the field: fixed to the window, closed by Escape or a press elsewhere. */
function useDrop(open: boolean, setOpen: (open: boolean) => void) {
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const { present, state } = usePresence(open);
  const place = useFloating(button, panel, present, "bottom", "start");
  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !button.current?.parentElement?.contains(target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('[role="grid"] button[tabindex="0"]')?.focus());
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, setOpen]);
  return { button, panel, place, present, state };
}

/** One day: the field shows it written out; the whole field opens a month to pick from. */
export function DatePicker({
  value,
  onChange,
  label,
  words,
  min,
  max,
  clearable = false,
  className,
}: {
  value: Day | null;
  onChange: (day: Day | null) => void;
  label: string;
  words: DateWords;
  min?: Day;
  max?: Day;
  clearable?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const { button, panel, place, present, state } = useDrop(open, setOpen);
  return (
    <>
      <Trigger
        label={label}
        text={value === null ? null : words.format(value)}
        open={open}
        onOpen={() => { setOpen(!open); }}
        onClear={clearable ? () => { onChange(null); } : undefined}
        clear={words.clear}
        controls={id}
        triggerRef={button}
        className={className}
      />
      {present &&
        createPortal(
          <div ref={panel} id={id} data-state={state} role="dialog" aria-label={label} style={{ top: place?.top ?? -9999, left: place?.left ?? -9999 }} className="ui-float fixed z-50 rounded-xl border border-line-strong bg-raised p-3 shadow-pop">
            <Calendar
              value={{ from: value, to: null }}
              words={words}
              {...(min === undefined ? {} : { min })}
              {...(max === undefined ? {} : { max })}
              onPick={(day) => {
                onChange(day);
                setOpen(false);
                button.current?.focus();
              }}
            />
          </div>,
          document.body,
        )}
    </>
  );
}

export interface RangePreset {
  label: string;
  range: () => { from: Day; to: Day };
}

/** The usual spans of a console's lists: today, yesterday, 7 and 30 days, this month. */
export function standardPresets(labels: { today: string; yesterday: string; week: string; month30: string; thisMonth: string }): RangePreset[] {
  return [
    { label: labels.today, range: () => ({ from: today(), to: today() }) },
    { label: labels.yesterday, range: () => ({ from: addDays(today(), -1), to: addDays(today(), -1) }) },
    { label: labels.week, range: () => ({ from: addDays(today(), -6), to: today() }) },
    { label: labels.month30, range: () => ({ from: addDays(today(), -29), to: today() }) },
    { label: labels.thisMonth, range: () => ({ from: `${today().slice(0, 8)}01`, to: today() }) },
  ];
}

/**
 * A span of days: the whole field opens a month; the first press is the
 * start, the second the end (either order). The usual spans are one press
 * away at the left. Values are `YYYY-MM-DD`.
 */
export function DateRange({
  from,
  to,
  onChange,
  label,
  words,
  presets = [],
  max,
  clearable = true,
  className,
}: {
  from: Day | null;
  to: Day | null;
  onChange: (next: { from: Day | null; to: Day | null }) => void;
  label: string;
  words: DateWords;
  presets?: readonly RangePreset[];
  max?: Day;
  clearable?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<{ from: Day | null; to: Day | null }>({ from, to });
  const id = useId();
  const { button, panel, place, present, state } = useDrop(open, setOpen);
  const text = from === null ? null : to === null || to === from ? words.format(from) : `${words.format(from)} – ${words.format(to)}`;
  const finish = (next: { from: Day; to: Day }) => {
    onChange(next);
    setOpen(false);
    button.current?.focus();
  };

  return (
    <>
      <Trigger
        label={label}
        text={text}
        open={open}
        onOpen={() => {
          setDraft({ from, to });
          setOpen(!open);
        }}
        onClear={clearable ? () => { onChange({ from: null, to: null }); } : undefined}
        clear={words.clear}
        controls={id}
        triggerRef={button}
        className={className}
      />
      {present &&
        createPortal(
          <div ref={panel} id={id} data-state={state} role="dialog" aria-label={label} style={{ top: place?.top ?? -9999, left: place?.left ?? -9999 }} className="ui-float fixed z-50 flex gap-3 rounded-xl border border-line-strong bg-raised p-3 shadow-pop">
            {presets.length > 0 && (
              <ul className="flex w-32 flex-col gap-0.5 border-r border-line pr-3">
                {presets.map((preset) => (
                  <li key={preset.label}>
                    <button type="button" onClick={() => { finish(preset.range()); }} className="flex h-8 w-full items-center rounded-md px-2 text-left text-sm text-muted transition-colors hover:bg-control hover:text-fg">
                      {preset.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <Calendar
              value={draft}
              words={words}
              {...(max === undefined ? {} : { max })}
              onPick={(day) => {
                // The first press starts a span; the second ends it, whichever comes first.
                if (draft.from === null || draft.to !== null) {
                  setDraft({ from: day, to: null });
                } else {
                  finish(day < draft.from ? { from: day, to: draft.from } : { from: draft.from, to: day });
                }
              }}
            />
          </div>,
          document.body,
        )}
    </>
  );
}
