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
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
      {icon !== undefined && (
        <span aria-hidden="true" className="shrink-0 text-faint [&_svg]:size-[15px]">
          {icon}
        </span>
      )}
      <ol className="flex min-w-0 items-center gap-1.5">
        {steps.map((step, index) => {
          const last = index === steps.length - 1;
          return (
            <li key={step.label} className="flex min-w-0 items-center gap-1.5">
              {index > 0 && <ChevronRight size={13} aria-hidden="true" className="shrink-0 text-faint" />}
              {last || step.href === undefined ? (
                <span aria-current={last ? "page" : undefined} className={last ? "truncate font-medium text-fg" : "truncate text-faint"}>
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
                  className="truncate text-faint transition-colors hover:text-fg"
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
