import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'

const Button = React.forwardRef(({ asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button'
  return <Comp  ref={ref} {...props} />
})
Button.displayName = 'Button'

export { Button }
