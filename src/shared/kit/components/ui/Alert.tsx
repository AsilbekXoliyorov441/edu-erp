import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

const LOOK = {
  info: { icon: Info, box: "border-info/30 bg-info-soft", ink: "text-info" },
  ok: { icon: CircleCheck, box: "border-ok/30 bg-ok-soft", ink: "text-ok" },
  warn: { icon: TriangleAlert, box: "border-warn/30 bg-warn-soft", ink: "text-warn" },
  danger: { icon: CircleAlert, box: "border-danger/30 bg-danger-soft", ink: "text-danger" },
} as const;

/**
 * Something the page must say before its content: the ledger does not add
 * up, an account is blocked, a sync is behind. A title, what it means, what
 * to do (an action at the right). `danger` is announced at once.
 */
export function Alert({
  tone = "info",
  title,
  children,
  action,
  className,
}: {
  tone?: keyof typeof LOOK;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const look = LOOK[tone];
  const Icon = look.icon;
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex items-start gap-3 rounded-lg border px-3.5 py-3", look.box, className)}>
      <Icon size={17} aria-hidden="true" className={cn("mt-px shrink-0", look.ink)} />
      <div className="flex min-w-0 grow flex-col gap-0.5">
        <p className={cn("text-sm font-semibold", look.ink)}>{title}</p>
        {children !== undefined && <div className="text-sm text-muted">{children}</div>}
      </div>
      {action !== undefined && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}
