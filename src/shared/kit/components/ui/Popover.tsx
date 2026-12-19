import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { cn } from "../../lib/cn";
import { useFloating, usePresence, type Align } from "./floating";

/**
 * A panel that opens beside its button (filters, a quick form, details):
 * fixed to the window, closed by Escape or a press elsewhere, the keyboard
 * back on the button after. Not modal: the page stays usable.
 */
export function Popover({
  trigger,
  children,
  label,
  align = "start",
  className,
}: {
  trigger: (props: {
    ref: React.Ref<HTMLButtonElement>;
    "aria-expanded": boolean;
    "aria-controls": string;
    onClick: () => void;
  }) => ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  label: string;
  align?: Align;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const { present, state } = usePresence(open);
  const place = useFloating(button, panel, present, "bottom", align);
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <>
      {trigger({ ref: button, "aria-expanded": open, "aria-controls": id, onClick: () => { setOpen((now) => !now); } })}
      {present &&
        createPortal(
          <div
            ref={panel}
            data-state={state}
            id={id}
            role="dialog"
            aria-label={label}
            style={{ top: place?.top ?? -9999, left: place?.left ?? -9999 }}
            className={cn("ui-float fixed z-50 w-72 rounded-lg border border-line-strong bg-raised p-3 shadow-pop", className)}
          >
            {typeof children === "function" ? children(close) : children}
          </div>,
          document.body,
        )}
    </>
  );
}
