import { cloneElement, useId, useRef, useState, type ReactElement } from "react";
import { createPortal } from "react-dom";

import { useFloating, usePresence, type Side } from "./floating";

/**
 * A few words about what is under the pointer or the keyboard: an icon
 * button's name, a cut text whole. Never the only place something is said
 * that the person needs: it is a hint.
 */
export function Tooltip({
  text,
  side = "top",
  children,
}: {
  text: string;
  side?: Side;
  children: ReactElement<Record<string, unknown>>;
}) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const id = useId();
  const { present, state } = usePresence(open, 100);
  const place = useFloating(anchor, tip, present, side, "center");
  const show = () => {
    setOpen(true);
  };
  const hide = () => {
    setOpen(false);
  };

  return (
    <>
      {cloneElement(children, {
        ref: anchor,
        "aria-describedby": open ? id : undefined,
        onMouseEnter: show,
        onMouseLeave: hide,
        onFocus: show,
        onBlur: hide,
      })}
      {present &&
        createPortal(
          <span
            ref={tip}
            data-state={state}
            id={id}
            role="tooltip"
            style={{ top: place?.top ?? -9999, left: place?.left ?? -9999 }}
            className="ui-float pointer-events-none fixed z-50 max-w-64 rounded-md border border-line-strong bg-raised px-2 py-1 text-xs font-medium text-fg shadow-pop"
          >
            {text}
          </span>,
          document.body,
        )}
    </>
  );
}
