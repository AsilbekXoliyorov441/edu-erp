import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'

const Dialog = DialogPrimitive.Root
const DialogTrigger = DialogPrimitive.Trigger
const DialogClose = DialogPrimitive.Close
const DialogPortal = DialogPrimitive.Portal

const DialogOverlay = React.forwardRef(({ ...props }, ref) => (
  <DialogPrimitive.Overlay className="ui-overlay"
    ref={ref}
    {...props}
  />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

const DialogContent = React.forwardRef(({ children, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content className="ui-dialog"
      ref={ref}
      {...props}
    >
      {children}
      <DialogPrimitive.Close className="ui-dialog-close">
        <X />
        <span className="sr-only">Yopish</span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPortal>
))
DialogContent.displayName = DialogPrimitive.Content.displayName

const DialogHeader = ({ ...props }) => (
  <div className="ui-dialog-header"  {...props} />
)

const DialogFooter = ({ ...props }) => (
  <div className="ui-dialog-footer"  {...props} />
)

const DialogTitle = React.forwardRef(({ ...props }, ref) => (
  <DialogPrimitive.Title className="ui-dialog-title" ref={ref}  {...props} />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

const DialogDescription = React.forwardRef(({ ...props }, ref) => (
  <DialogPrimitive.Description className="ui-dialog-desc" ref={ref}  {...props} />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}
