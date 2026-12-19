import { cn } from '@/shared/lib/utils'

function Switch({ checked, onCheckedChange, disabled, className, ...props }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(
        'relative inline-flex h-[18px] w-8 shrink-0 cursor-pointer items-center rounded-full border border-transparent outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-accent' : 'bg-control',
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'pointer-events-none block size-3 translate-x-[3px] rounded-full bg-surface transition-transform',
          checked && 'translate-x-[17px]',
        )}
      />
    </button>
  )
}

export { Switch }
