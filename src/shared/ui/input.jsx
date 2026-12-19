import * as React from 'react'
import { cn } from '@/shared/lib/utils'

const Input = React.forwardRef(({ className, type = 'text', ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      'flex h-[42px] w-full rounded-[10px] border border-line bg-surface px-3.5 text-[15px] text-fg shadow-[0_1px_2px_rgb(15_23_42/.05)] transition-[border-color,box-shadow] outline-none placeholder:text-[#98a2b3] hover:border-line-strong focus-visible:border-[#3b82f6] focus-visible:shadow-[0_0_0_4px_rgb(37_99_235/.14)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger',
      className,
    )}
    {...props}
  />
))
Input.displayName = 'Input'

export { Input }
