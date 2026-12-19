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
    >
      <div>
        <div>
          <div>
            <h2 id={titleId}>
              {title}
            </h2>
            {description !== undefined && <div>{description}</div>}
          </div>
          <button type="button" onClick={onClose} aria-label={closeLabel}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div>{children}</div>
        {footer !== undefined && <div>{footer}</div>}
      </div>
    </dialog>
  );
}
