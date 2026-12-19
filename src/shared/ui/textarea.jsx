import * as React from 'react'
import { cn } from '@/shared/lib/utils'

const Textarea = React.forwardRef(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[80px] w-full rounded-lg border border-line bg-surface px-2.5 py-2 text-sm text-fg transition-colors outline-none placeholder:text-faint hover:border-line-strong focus-visible:border-accent disabled:cursor-not-allowed disabled:opacity-50',
      className,
    )}
    {...props}
  />
))
Textarea.displayName = 'Textarea'

export { Textarea }
