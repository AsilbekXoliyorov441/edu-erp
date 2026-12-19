import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'

const VARIANT = { default: 'btn-primary', secondary: 'btn-soft', outline: 'btn-soft', ghost: 'btn-ghost', destructive: 'btn-danger', coin: 'btn-coin', link: 'btn-link' }
const SIZE = { default: '', sm: 'btn-sm', xs: 'btn-sm', lg: 'btn-lg', xl: 'btn-lg', icon: 'btn-icon' }

const Button = React.forwardRef(({ variant = 'default', size = 'default', asChild = false, className, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button'
  const cls = ['btn', VARIANT[variant] ?? 'btn-primary', SIZE[size] ?? '', className].filter(Boolean).join(' ')
  return <Comp className={cls} ref={ref} {...props} />
})
Button.displayName = 'Button'

export { Button }
