import { cn } from '@/shared/lib/utils'

/** Nothing here yet: what this place holds and the next step. A quiet icon, no coloured square. */
function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 px-6 py-12 text-center', className)}>
      {Icon && <Icon className="size-5 text-faint" strokeWidth={1.75} aria-hidden="true" />}
      <div className="flex flex-col gap-1">
        <p className="text-base font-semibold text-fg">{title}</p>
        {description && <p className="max-w-sm text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export { EmptyState }
