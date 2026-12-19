import { CircleAlert, Inbox, Lock } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

/** A grey block in the shape of what is loading: same size, so nothing jumps when it arrives. */
export function Skeleton({  }: { className?: string }) {
  return <span aria-hidden="true" />;
}

function State({
  icon,
  title,
  children,
  action,
  tone = "neutral",
  role,
}: {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: "neutral" | "danger";
  className?: string | undefined;
  role?: "alert" | "status";
}) {
  return (
    <div role={role}>
      <span
        aria-hidden="true"
      >
        {icon}
      </span>
      <div>
        <p>{title}</p>
        {children !== undefined && <p>{children}</p>}
      </div>
      {action}
    </div>
  );
}

/** Nothing here yet: what this place holds, and the next step (a button), never just "No data". */
export function EmptyState(props: { title: string; children?: ReactNode; action?: ReactNode; icon?: ReactNode; className?: string }) {
  return <State icon={props.icon ?? <Inbox />} role="status" {...props} />;
}

/** It failed: what happened in words, the code and request id to quote, and a way to try again. */
export function ErrorState({
  title,
  children,
  code,
  action,
  }: {
  title: string;
  children?: ReactNode;
  /** `forbidden · 01a17e21-…`: what support asks for. */
  code?: string | undefined;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <State
      icon={<CircleAlert />}
      tone="danger"
      role="alert"
      title={title}
      action={
        <>
          {code !== undefined && <code>{code}</code>}
          {action}
        </>
      }
    >
      {children}
    </State>
  );
}

/** Not this person's to open: said plainly, with whom to ask. */
export function NoAccess(props: { title: string; children?: ReactNode; className?: string }) {
  return <State icon={<Lock />} role="status" {...props} />;
}
