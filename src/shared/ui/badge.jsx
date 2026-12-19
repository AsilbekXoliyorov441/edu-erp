const TONE = { default: 'pill-blue', secondary: 'pill-neutral', success: 'pill-green', warning: 'pill-amber', destructive: 'pill-red', coin: 'pill-amber', outline: 'pill-outline' }

function Badge({ variant = 'default', className, ...props }) {
  return <span className={['pill', TONE[variant] ?? 'pill-blue', className].filter(Boolean).join(' ')} {...props} />
}

export { Badge }
