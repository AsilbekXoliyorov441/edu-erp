import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

import { cn } from "../../lib/cn";
import { Button } from "./Button";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Under the title: what this is about and what follows from it. */
  description?: ReactNode;
  children?: ReactNode;
  /** The buttons at the foot, the main one last (at the right). */
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  /** The words of the close button, for a screen reader. */
  closeLabel: string;
}

const WIDTH = { sm: "w-[min(420px,calc(100vw-2rem))]", md: "w-[min(560px,calc(100vw-2rem))]", lg: "w-[min(760px,calc(100vw-2rem))]" };

/**
 * A modal: the browser's own <dialog> (the page behind is inert, Escape
 * closes, the keyboard goes back to what opened it). Title, a line on what
 * it is about, the body, and the actions at the foot.
 */
export function Dialog({ open, onClose, title, description, children, footer, size = "md", closeLabel }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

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
      aria-describedby={description === undefined ? undefined : descriptionId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={cn(
        "ui-modal m-auto max-h-[calc(100dvh-4rem)] overflow-hidden rounded-xl border border-line-strong bg-surface p-0 text-fg shadow-pop",
        WIDTH[size],
      )}
    >
      <div className="flex max-h-[calc(100dvh-4rem)] flex-col">
        <div className="flex items-start gap-3 px-5 pt-5 pb-3">
          <div className="flex min-w-0 grow flex-col gap-1">
            <h2 id={titleId} className="text-lg font-semibold">
              {title}
            </h2>
            {description !== undefined && (
              <p id={descriptionId} className="text-sm text-muted">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="-mt-1 -mr-1 flex size-7 shrink-0 items-center justify-center rounded-md text-faint transition-colors hover:bg-raised hover:text-fg"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {children !== undefined && <div className="scrollbar-thin min-h-0 overflow-y-auto px-5 pb-4">{children}</div>}
        {footer !== undefined && (
          <div className="flex justify-end gap-2 border-t border-line bg-canvas px-5 py-3">{footer}</div>
        )}
      </div>
    </dialog>
  );
}

/**
 * The one way an action is confirmed: what will happen, what follows, the
 * action named on its button (never "OK"). Busy while it runs; a failure is
 * said inside it, so nothing is lost.
 */
export function Confirm({
  open,
  onClose,
  title,
  description,
  action,
  cancel,
  onConfirm,
  busy = false,
  error,
  danger = false,
  closeLabel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: ReactNode;
  action: string;
  cancel: string;
  onConfirm: () => void;
  busy?: boolean;
  error?: ReactNode;
  danger?: boolean;
  closeLabel: string;
  children?: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      closeLabel={closeLabel}
      footer={
        <>
          <Button onClick={onClose}>{cancel}</Button>
          <Button variant={danger ? "danger" : "primary"} busy={busy} onClick={onConfirm}>
            {action}
          </Button>
        </>
      }
    >
      {(children !== undefined || error !== undefined) && (
        <div className="flex flex-col gap-3">
          {children}
          {error !== undefined && (
            <div role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
              {error}
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
