import * as React from 'react'
import { cn } from '@/shared/lib/utils'

const Textarea = React.forwardRef(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[96px] w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-[15px] focus-visible:shadow-[0_0_0_4px_rgb(37_99_235/.14)] text-fg transition-colors outline-none placeholder:text-faint hover:border-line-strong focus-visible:border-accent disabled:cursor-not-allowed disabled:opacity-50',
      className,
    )}
    {...props}
  />
))
Textarea.displayName = 'Textarea'

export { Textarea }
