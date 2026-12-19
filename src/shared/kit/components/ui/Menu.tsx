import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { cn } from "../../lib/cn";
import { useFloating, usePresence, type Align } from "./floating";

export interface MenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Its own shortcut, at the right. */
  hint?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

interface MenuProps {
  /** The button that opens it: rendered by the caller, given its props here. */
  trigger: (props: {
    ref: React.Ref<HTMLButtonElement>;
    "aria-haspopup": "menu";
    "aria-expanded": boolean;
    "aria-controls": string;
    onClick: () => void;
    onKeyDown: (event: React.KeyboardEvent) => void;
  }) => ReactNode;
  /** Groups of items, a hairline between groups. */
  items: readonly (readonly MenuItem[])[];
  label: string;
  align?: Align;
}

/**
 * What can be done to a thing, behind one button (a row's "…"): a menu that
 * opens beside it, arrows to move, Enter to choose, Escape or a press
 * elsewhere to close, the keyboard back on the button after.
 */
export function Menu({ trigger, items, label, align = "end" }: MenuProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const { present, state } = usePresence(open);
  const place = useFloating(button, list, present, "bottom", align);
  const flat = items.flat().filter((item) => item.disabled !== true);

  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const close = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!list.current?.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => {
      document.removeEventListener("mousedown", close);
    };
  }, [open]);

  const shut = () => {
    setOpen(false);
    button.current?.focus();
  };

  return (
    <>
      {trigger({
        ref: button,
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-controls": id,
        onClick: () => {
          setActive(0);
          setOpen((now) => !now);
        },
        onKeyDown: (event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive(0);
            setOpen(true);
          }
        },
      })}
      {present &&
        createPortal(
          <div
            ref={list}
            data-state={state}
            id={id}
            role="menu"
            aria-label={label}
            tabIndex={-1}
            aria-activedescendant={`${id}-${String(active)}`}
            style={{ top: place?.top ?? -9999, left: place?.left ?? -9999 }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((at) => (at + 1) % flat.length);
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((at) => (at - 1 + flat.length) % flat.length);
              } else if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                const item = flat[active];
                shut();
                item?.onSelect();
              } else if (event.key === "Escape" || event.key === "Tab") {
                event.preventDefault();
                shut();
              }
            }}
          >
            {items.map((group, groupIndex) => (
              <div key={group[0]?.id ?? groupIndex} role="group">
                {group.map((item) => {
                  const at = flat.indexOf(item);
                  return (
                    <div
                      key={item.id}
                      id={at >= 0 ? `${id}-${String(at)}` : undefined}
                      role="menuitem"
                      aria-disabled={item.disabled || undefined}
                      onMouseMove={() => {
                        if (at >= 0) setActive(at);
                      }}
                      onClick={() => {
                        if (item.disabled === true) return;
                        shut();
                        item.onSelect();
                      }}
                    >
                      {item.icon !== undefined && <span aria-hidden="true">{item.icon}</span>}
                      <span>{item.label}</span>
                      {item.hint}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
