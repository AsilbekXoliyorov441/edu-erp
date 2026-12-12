/**
 * Where a floating thing (a menu, a popover, a tooltip) stands: fixed to the
 * window beside its trigger, on the side with room, kept inside the window.
 * Fixed, so no scrolling or clipping box around the trigger can cut it.
 */
import { useLayoutEffect, useState, type RefObject } from "react";

export type Side = "bottom" | "top" | "right";
export type Align = "start" | "end" | "center";

const GAP = 6;
const EDGE = 8;

export function useFloating(
  trigger: RefObject<HTMLElement | null>,
  floating: RefObject<HTMLElement | null>,
  open: boolean,
  side: Side = "bottom",
  align: Align = "start",
): { top: number; left: number } | null {
  const [place, setPlace] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) {
      setPlace(null);
      return;
    }
    const measure = () => {
      const anchor = trigger.current?.getBoundingClientRect();
      const box = floating.current?.getBoundingClientRect();
      if (anchor === undefined || box === undefined) return;
      const width = window.innerWidth;
      const height = window.innerHeight;
      let top: number;
      let left: number;
      if (side === "right") {
        top = anchor.top + anchor.height / 2 - box.height / 2;
        left = anchor.right + GAP;
      } else {
        // Below, unless there is no room there and there is above.
        const below = anchor.bottom + GAP + box.height <= height - EDGE || anchor.top - GAP - box.height < EDGE;
        top = side === "top" && anchor.top - GAP - box.height >= EDGE ? anchor.top - GAP - box.height : below ? anchor.bottom + GAP : anchor.top - GAP - box.height;
        left =
          align === "end"
            ? anchor.right - box.width
            : align === "center"
              ? anchor.left + anchor.width / 2 - box.width / 2
              : anchor.left;
      }
      setPlace({
        top: Math.max(EDGE, Math.min(top, height - box.height - EDGE)),
        left: Math.max(EDGE, Math.min(left, width - box.width - EDGE)),
      });
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, side, align, trigger, floating]);

  return place;
}

/**
 * Keeps a floating thing on the page while it plays its closing motion:
 * `present` stays true for `ms` after `open` turns false, and `state` says
 * which motion to play (`data-state` on the element, `.ui-float` in tokens.css).
 */
export function usePresence(open: boolean, ms = 120): { present: boolean; state: "open" | "closed" } {
  const [present, setPresent] = useState(open);
  useLayoutEffect(() => {
    if (open) {
      setPresent(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setPresent(false);
    }, ms);
    return () => {
      window.clearTimeout(timer);
    };
  }, [open, ms]);
  return { present: open || present, state: open ? "open" : "closed" };
}
