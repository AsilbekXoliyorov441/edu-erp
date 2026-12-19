import * as React from 'react'

/** Masked numeric PIN field (4–6 digits). Strips anything that isn't a digit. */
export const PinInput = React.forwardRef(({ value, onChange, ...props }, ref) => (
  <input className="ui-input ui-pin"
    ref={ref}
    type="password"
    inputMode="numeric"
    autoComplete="off"
    maxLength={6}
    value={value}
    onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
    {...props}
  />
))
PinInput.displayName = 'PinInput'
