import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

export interface TimelineEvent {
  id: string;
  /** What happened, as a sentence: "Zarina Bekova tashrifni qabul qildi". */
  title: ReactNode;
  /** When: "14:23", "2-okt, 09:10". */
  time: string;
  /** Whose doing: "Tizim", "Dispetcher: Aziza", "Mijoz ilovasi". */
  who?: string;
  /** More: a reason, a sum, what changed. */
  detail?: ReactNode;
  /** The dot's colour: what kind of step it was. */
  tone?: "neutral" | "accent" | "ok" | "warn" | "danger";
  icon?: ReactNode;
}

const DOT = {
  neutral: "bg-control text-faint",
  accent: "bg-accent-soft text-accent",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
};

/**
 * A thing's history, the newest first: when, whose doing, what happened in
 * words, and what more there is to say. A real ordered list.
 */
export function Timeline({ events, label }: { events: readonly TimelineEvent[]; label: string }) {
  return (
    <ol aria-label={label} className="flex flex-col">
      {events.map((event, index) => (
        <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
          {index < events.length - 1 && <span aria-hidden="true" className="absolute top-7 bottom-0 left-[13px] w-px bg-line" />}
          <span aria-hidden="true" className={cn("relative flex size-7 shrink-0 items-center justify-center rounded-full [&_svg]:size-3.5", DOT[event.tone ?? "neutral"])}>
            {event.icon ?? <span className="size-1.5 rounded-full bg-current" />}
          </span>
          <div className="flex min-w-0 grow flex-col gap-0.5 pt-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className="text-sm text-fg">{event.title}</p>
              <time className="num shrink-0 text-xs text-faint">{event.time}</time>
            </div>
            {event.who !== undefined && <p className="text-xs text-faint">{event.who}</p>}
            {event.detail !== undefined && <div className="mt-1 rounded-lg bg-raised px-3 py-2 text-sm text-muted">{event.detail}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
