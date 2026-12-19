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
    <div>
      <p aria-hidden="true">
        {code}
      </p>
      <div>
        <h1>{title}</h1>
        {children !== undefined && <p>{children}</p>}
      </div>
      {actions !== undefined && <div>{actions}</div>}
      {reference !== undefined && <code>{reference}</code>}
    </div>
  );
}
