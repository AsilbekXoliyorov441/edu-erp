import { CircleAlert, Inbox, Lock } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

/** A grey block in the shape of what is loading: same size, so nothing jumps when it arrives. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("block animate-pulse rounded-md bg-control", className)} />;
}

function State({
  icon,
  title,
  children,
  action,
  tone = "neutral",
  className,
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
    <div role={role} className={cn("flex flex-col items-center gap-3 px-6 py-14 text-center", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "flex size-10 items-center justify-center rounded-xl [&_svg]:size-5",
          tone === "danger" ? "bg-danger-soft text-danger" : "bg-control text-faint",
        )}
      >
        {icon}
      </span>
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-base font-semibold">{title}</p>
        {children !== undefined && <p className="text-sm text-muted">{children}</p>}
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
  className,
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
          {code !== undefined && <code className="rounded-md bg-control px-2 py-0.5 font-mono text-xs text-faint">{code}</code>}
          {action}
        </>
      }
      className={className}
    >
      {children}
    </State>
  );
}

/** Not this person's to open: said plainly, with whom to ask. */
export function NoAccess(props: { title: string; children?: ReactNode; className?: string }) {
  return <State icon={<Lock />} role="status" {...props} />;
}
