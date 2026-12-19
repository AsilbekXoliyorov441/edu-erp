import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "../../lib/cn";

const LOOK = {
  info: { icon: Info },
  ok: { icon: CircleCheck },
  warn: { icon: TriangleAlert },
  danger: { icon: CircleAlert },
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
    <div role={tone === "danger" ? "alert" : "status"}>
      <Icon size={17} aria-hidden="true" />
      <div>
        <p>{title}</p>
        {children !== undefined && <div>{children}</div>}
      </div>
      {action !== undefined && <div>{action}</div>}
    </div>
  );
}
