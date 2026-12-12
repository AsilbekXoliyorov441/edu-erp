import { Toaster as Sonner } from 'sonner'

const Toaster = (props) => (
  <Sonner
    className="toaster group"
    position="top-center"
    toastOptions={{
      classNames: {
        toast: 'bg-surface! border-line-strong! rounded-xl! shadow-pop! text-fg! text-sm!',
        title: 'text-sm! font-medium!',
        description: 'text-muted!',
        actionButton: 'bg-primary! text-on-primary!',
        cancelButton: 'bg-raised! text-muted!',
      },
    }}
    {...props}
  />
)

export { Toaster }
