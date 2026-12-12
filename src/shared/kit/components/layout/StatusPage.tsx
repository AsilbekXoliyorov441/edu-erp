import type { ReactNode } from "react";

/**
 * A whole page that says why there is no page: 404 (not here), 403 (not
 * yours), 500 (it broke). The code large and quiet, a sentence on what
 * happened, what to do (a way back home, a retry), and for a failure the
 * request id to quote. Inside the shell (the sidebar stays) or on its own.
 */
export function StatusPage({
  code,
  title,
  children,
  actions,
  reference,
}: {
  code: string;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  /** What support asks for: `request 01a17e21-…`. */
  reference?: string;
}) {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-5 px-6 py-16 text-center">
      <p aria-hidden="true" className="num text-[5.5rem] leading-none font-semibold tracking-[-0.04em] text-line-strong">
        {code}
      </p>
      <div className="flex max-w-md flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">{title}</h1>
        {children !== undefined && <p className="text-base text-muted">{children}</p>}
      </div>
      {actions !== undefined && <div className="flex flex-wrap justify-center gap-2">{actions}</div>}
      {reference !== undefined && <code className="rounded-md bg-control px-2 py-1 font-mono text-xs text-faint">{reference}</code>}
    </div>
  );
}
