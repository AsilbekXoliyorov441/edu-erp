import * as React from 'react'

/** A panel on the canvas: surface, one hairline, radius 10. No shadow, no glass. */
const Card = React.forwardRef(({ ...props }, ref) => (
  <div ref={ref}  {...props} />
))
Card.displayName = 'Card'

const CardHeader = React.forwardRef(({ ...props }, ref) => (
  <div ref={ref}  {...props} />
))
CardHeader.displayName = 'CardHeader'

const CardTitle = React.forwardRef(({ ...props }, ref) => (
  <h3 ref={ref}  {...props} />
))
CardTitle.displayName = 'CardTitle'

const CardDescription = React.forwardRef(({ ...props }, ref) => (
  <p ref={ref}  {...props} />
))
CardDescription.displayName = 'CardDescription'

// Full padding by default — CardContent is often used without a CardHeader above it.
// Where a CardHeader precedes it, pass `pt-0` at the call site.
const CardContent = React.forwardRef(({ ...props }, ref) => (
  <div ref={ref}  {...props} />
))
CardContent.displayName = 'CardContent'

const CardFooter = React.forwardRef(({ ...props }, ref) => (
  <div ref={ref}  {...props} />
))
CardFooter.displayName = 'CardFooter'

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter }
