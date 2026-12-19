import * as React from 'react'
import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog'

const AlertDialog = AlertDialogPrimitive.Root
const AlertDialogTrigger = AlertDialogPrimitive.Trigger
const AlertDialogPortal = AlertDialogPrimitive.Portal

const AlertDialogOverlay = React.forwardRef(({ ...props }, ref) => (
  <AlertDialogPrimitive.Overlay className="ui-overlay"
    ref={ref}
    {...props}
  />
))
AlertDialogOverlay.displayName = AlertDialogPrimitive.Overlay.displayName

const AlertDialogContent = React.forwardRef(({ ...props }, ref) => (
  <AlertDialogPortal>
    <AlertDialogOverlay />
    <AlertDialogPrimitive.Content className="ui-dialog"
      ref={ref}
      {...props}
    />
  </AlertDialogPortal>
))
AlertDialogContent.displayName = AlertDialogPrimitive.Content.displayName

const AlertDialogHeader = ({ ...props }) => (
  <div className="ui-dialog-header"  {...props} />
)

const AlertDialogFooter = ({ ...props }) => (
  <div className="ui-dialog-footer"  {...props} />
)

const AlertDialogTitle = React.forwardRef(({ ...props }, ref) => (
  <AlertDialogPrimitive.Title className="ui-dialog-title" ref={ref}  {...props} />
))
AlertDialogTitle.displayName = AlertDialogPrimitive.Title.displayName

const AlertDialogDescription = React.forwardRef(({ ...props }, ref) => (
  <AlertDialogPrimitive.Description className="ui-dialog-desc"
    ref={ref}
    {...props}
  />
))
AlertDialogDescription.displayName = AlertDialogPrimitive.Description.displayName

const AlertDialogAction = React.forwardRef(({ ...props }, ref) => (
  <AlertDialogPrimitive.Action className="btn btn-primary" ref={ref}  {...props} />
))
AlertDialogAction.displayName = AlertDialogPrimitive.Action.displayName

const AlertDialogCancel = React.forwardRef(({ ...props }, ref) => (
  <AlertDialogPrimitive.Cancel className="btn btn-soft" ref={ref}  {...props} />
))
AlertDialogCancel.displayName = AlertDialogPrimitive.Cancel.displayName

export {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
}
