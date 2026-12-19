import * as React from 'react'
import { cn } from '@/shared/lib/utils'

/** A panel on the canvas: surface, one hairline, radius 10. No shadow, no glass. */
const Card = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('min-w-0 rounded-xl border border-line bg-surface', className)} {...props} />
))
Card.displayName = 'Card'

const CardHeader = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('flex flex-col gap-1 px-6 pt-6 pb-4', className)} {...props} />
))
CardHeader.displayName = 'CardHeader'

const CardTitle = React.forwardRef(({ className, ...props }, ref) => (
  <h3 ref={ref} className={cn('text-[18px] font-[750] tracking-[-0.02em] text-fg', className)} {...props} />
))
CardTitle.displayName = 'CardTitle'

const CardDescription = React.forwardRef(({ className, ...props }, ref) => (
  <p ref={ref} className={cn('text-[14px] font-medium text-muted', className)} {...props} />
))
CardDescription.displayName = 'CardDescription'

// Full padding by default — CardContent is often used without a CardHeader above it.
// Where a CardHeader precedes it, pass `pt-0` at the call site.
const CardContent = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-6', className)} {...props} />
))
CardContent.displayName = 'CardContent'

const CardFooter = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('flex items-center border-t border-line px-6 py-4', className)} {...props} />
))
CardFooter.displayName = 'CardFooter'

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter }
