import * as React from 'react'

const Textarea = React.forwardRef(({ ...props }, ref) => (
  <textarea
    ref={ref}
    {...props}
  />
))
Textarea.displayName = 'Textarea'

export { Textarea }
