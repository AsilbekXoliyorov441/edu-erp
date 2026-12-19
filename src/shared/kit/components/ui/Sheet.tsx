import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

import { cn } from "../../lib/cn";

/**
 * A panel from the side, over the page: one thing opened from a list (an
 * order from the board) without leaving the list, or a long form. The
 * browser's own modal <dialog>: Escape closes, the page behind is inert, the
 * keyboard goes back to the row that opened it.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = "md",
  closeLabel,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: "md" | "lg";
  closeLabel: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog === null) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={cn(
        "ui-sheet fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh max-w-[calc(100vw-2rem)] border-l border-line-strong bg-surface p-0 text-fg shadow-pop",
        width === "md" ? "w-[440px]" : "w-[640px]",
      )}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-start gap-3 border-b border-line px-5 py-4">
          <div className="flex min-w-0 grow flex-col gap-1">
            <h2 id={titleId} className="text-lg font-semibold">
              {title}
            </h2>
            {description !== undefined && <div className="text-sm text-muted">{description}</div>}
          </div>
          <button type="button" onClick={onClose} aria-label={closeLabel} className="-mr-1 flex size-7 shrink-0 items-center justify-center rounded-md text-faint transition-colors hover:bg-raised hover:text-fg">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="scrollbar-thin min-h-0 grow overflow-y-auto px-5 py-4">{children}</div>
        {footer !== undefined && <div className="flex justify-end gap-2 border-t border-line bg-canvas px-5 py-3">{footer}</div>}
      </div>
    </dialog>
  );
}
