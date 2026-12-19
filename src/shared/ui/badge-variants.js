import { cva } from 'class-variance-authority'

/** A word and its tone, square-ish (radius 6), 20 px tall. Never colour alone. */
export const badgeVariants = cva(
  'inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 text-xs font-medium [&_svg]:size-3',
  {
    variants: {
      variant: {
        default: 'bg-accent-soft text-accent',
        secondary: 'bg-control text-muted',
        success: 'bg-ok-soft text-ok',
        warning: 'bg-warn-soft text-warn',
        destructive: 'bg-danger-soft text-danger',
        coin: 'bg-coin-soft text-coin',
        outline: 'border border-line text-muted',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)
