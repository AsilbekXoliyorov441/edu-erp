import { cva } from 'class-variance-authority'

/** admin-ui buttons: `default` is the ONE main action of a screen (ink, not brand);
 * everything else is `secondary`/`outline`; `ghost` in rows; `destructive` for what removes. */
export const buttonVariants = cva(
  'btn3d inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-transparent font-semibold transition-[transform,box-shadow,background,color,border-color] duration-150 disabled:pointer-events-none disabled:opacity-50 aria-disabled:opacity-70 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-[15px]',
  {
    variants: {
      variant: {
        default: 'btn3d-primary',
        secondary: 'btn3d-soft',
        outline: 'btn3d-soft',
        ghost: 'text-muted hover:bg-accent-soft hover:text-accent',
        destructive: 'btn3d-danger',
        coin: 'btn3d-coin',
        link: 'h-auto px-0 text-accent underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 text-[15px]',
        sm: 'h-9 gap-1.5 px-3 text-[14.5px] rounded-lg',
        lg: 'h-12 px-6 text-[15px] rounded-xl',
        icon: 'size-9 text-sm',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)
