
function Switch({ checked, onCheckedChange, disabled, ...props }) {
  return (
    <button className="ui-switch"
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      {...props}
    >
      <span className="ui-switch-thumb"
      />
    </button>
  )
}

export { Switch }
