import * as React from 'react'
import { cn } from '@/shared/lib/utils'

const Input = React.forwardRef(({ className, type = 'text', ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      'flex h-8 w-full rounded-lg border border-line bg-surface px-2.5 text-sm text-fg transition-colors outline-none placeholder:text-faint hover:border-line-strong focus-visible:border-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger',
      className,
    )}
    {...props}
  />
))
Input.displayName = 'Input'

export { Input }
