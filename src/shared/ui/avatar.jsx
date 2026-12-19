import * as React from 'react'
import * as AvatarPrimitive from '@radix-ui/react-avatar'

const Avatar = React.forwardRef(({ ...props }, ref) => (
  <AvatarPrimitive.Root className="ui-avatar"
    ref={ref}
    {...props}
  />
))
Avatar.displayName = AvatarPrimitive.Root.displayName

const AvatarImage = React.forwardRef(({ ...props }, ref) => (
  <AvatarPrimitive.Image className="ui-avatar-img" ref={ref}  {...props} />
))
AvatarImage.displayName = AvatarPrimitive.Image.displayName

const AvatarFallback = React.forwardRef(({ ...props }, ref) => (
  <AvatarPrimitive.Fallback className="ui-avatar-fallback"
    ref={ref}
    {...props}
  />
))
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName

export { Avatar, AvatarImage, AvatarFallback }
