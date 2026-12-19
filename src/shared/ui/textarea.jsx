import * as React from 'react'

const Textarea = React.forwardRef(({ ...props }, ref) => (
  <textarea className="ui-input ui-textarea"
    ref={ref}
    {...props}
  />
))
Textarea.displayName = 'Textarea'

export { Textarea }
