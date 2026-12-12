import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { useSyncExternalStore } from "react";

import { cn } from "../../lib/cn";

type ToastTone = "ok" | "danger" | "info";

interface ToastItem {
  id: number;
  /** Playing its way out; removed when that is over. */
  leaving?: boolean;
  tone: ToastTone;
  title: string;
  description?: string;
}

let items: ToastItem[] = [];
let next = 1;
const listeners = new Set<() => void>();
const emit = () => {
  for (const listener of listeners) listener();
};

/** Says that something happened: `toast("Saqlandi")`, `toast("Xato", { tone: "danger" })`. */
export function toast(title: string, options: { tone?: ToastTone; description?: string; ms?: number } = {}): void {
  const id = next++;
  items = [...items, { id, tone: options.tone ?? "ok", title, ...(options.description === undefined ? {} : { description: options.description }) }].slice(-4);
  emit();
  // A failure stays a little longer: it is more likely to be read twice.
  window.setTimeout(() => {
    dismiss(id);
  }, options.ms ?? (options.tone === "danger" ? 8000 : 4500));
}

function dismiss(id: number): void {
  if (!items.some((item) => item.id === id && item.leaving !== true)) return;
  items = items.map((item) => (item.id === id ? { ...item, leaving: true } : item));
  emit();
  // Gone once its way out has played (`.ui-toast` in tokens.css).
  window.setTimeout(() => {
    items = items.filter((item) => item.id !== id);
    emit();
  }, 160);
}

const ICON = { ok: CircleCheck, danger: CircleAlert, info: Info };
const INK = { ok: "text-ok", danger: "text-danger", info: "text-info" };

/** Where the toasts appear: once, at the app's root. Polite to a screen reader; a failure is assertive. */
export function Toaster({ closeLabel }: { closeLabel: string }) {
  const list = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => items,
  );
  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
      {list.map((item) => {
        const Icon = ICON[item.tone];
        return (
          <div
            key={item.id}
            role={item.tone === "danger" ? "alert" : "status"}
            data-state={item.leaving === true ? "closed" : "open"}
            className="ui-toast pointer-events-auto flex items-start gap-3 rounded-lg border border-line-strong bg-raised px-3.5 py-3 shadow-pop"
          >
            <Icon size={17} aria-hidden="true" className={cn("mt-px shrink-0", INK[item.tone])} />
            <div className="flex min-w-0 grow flex-col gap-0.5">
              <p className="text-sm font-medium">{item.title}</p>
              {item.description !== undefined && <p className="text-xs text-muted">{item.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => {
                dismiss(item.id);
              }}
              aria-label={closeLabel}
              className="-mt-0.5 -mr-1 flex size-6 shrink-0 items-center justify-center rounded-md text-faint hover:bg-control hover:text-fg"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
