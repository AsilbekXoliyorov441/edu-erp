import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

/** Where the page is, in the top bar: the section's icon, then each step, the last one bold. */
export function Crumbs({
  icon,
  steps,
}: {
  icon?: ReactNode;
  steps: readonly { label: string; href?: string; onOpen?: () => void }[];
}) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      {icon !== undefined && (
        <span aria-hidden="true">
          {icon}
        </span>
      )}
      <ol className="crumb-list">
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          return (
            <li className="crumb" key={step.label}>
              {index > 0 && <ChevronRight size={13} aria-hidden="true" />}
              {last || step.href === undefined ? (
                <span aria-current={last ? "page" : undefined}>
                  {step.label}
                </span>
              ) : (
                <a
                  href={step.href}
                  onClick={(event) => {
                    if (step.onOpen === undefined || event.metaKey || event.ctrlKey) return;
                    event.preventDefault();
                    step.onOpen();
                  }}
                >
                  {step.label}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
