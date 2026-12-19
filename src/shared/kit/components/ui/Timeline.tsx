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





};

/**
 * A thing's history, the newest first: when, whose doing, what happened in
 * words, and what more there is to say. A real ordered list.
 */
export function Timeline({ events, label }: { events: readonly TimelineEvent[]; label: string }) {
  return (
    <ol aria-label={label}>
      {events.map((event, index) => (
        <li key={event.id}>
          {index < events.length - 1 && <span aria-hidden="true" />}
          <span aria-hidden="true">
            {event.icon ?? <span />}
          </span>
          <div>
            <div>
              <p>{event.title}</p>
              <time>{event.time}</time>
            </div>
            {event.who !== undefined && <p>{event.who}</p>}
            {event.detail !== undefined && <div>{event.detail}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
