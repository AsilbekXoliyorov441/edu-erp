import { cva } from 'class-variance-authority'

/** admin-ui buttons: `default` is the ONE main action of a screen (ink, not brand);
 * everything else is `secondary`/`outline`; `ghost` in rows; `destructive` for what removes. */
export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 aria-disabled:opacity-70 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-[15px]',
  {
    variants: {
      variant: {
        default: 'bg-primary text-on-primary hover:bg-primary-hover',
        secondary: 'bg-control text-fg hover:bg-line-strong',
        outline: 'border border-line bg-surface text-fg hover:border-line-strong hover:bg-raised',
        ghost: 'text-muted hover:bg-raised hover:text-fg',
        destructive: 'bg-danger-soft text-danger hover:bg-danger hover:text-on-accent',
        coin: 'bg-coin-soft text-coin hover:bg-control',
        link: 'h-auto px-0 text-accent underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-8 px-3 text-sm',
        sm: 'h-7 gap-1.5 px-2.5 text-xs',
        lg: 'h-9 px-4 text-sm',
        icon: 'size-8 text-sm',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)
