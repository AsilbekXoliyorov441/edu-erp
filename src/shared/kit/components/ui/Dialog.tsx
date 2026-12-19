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
    >
      <div>
        <div>
          <div>
            <h2 id={titleId}>
              {title}
            </h2>
            {description !== undefined && (
              <p id={descriptionId}>
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {children !== undefined && <div>{children}</div>}
        {footer !== undefined && (
          <div>{footer}</div>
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
        <div>
          {children}
          {error !== undefined && (
            <div role="alert">
              {error}
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
