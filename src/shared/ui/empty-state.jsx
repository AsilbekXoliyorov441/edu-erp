
/** Nothing here yet: what this place holds and the next step. A quiet icon, no coloured square. */
function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div>
      {Icon && <Icon  strokeWidth={1.75} aria-hidden="true" />}
      <div>
        <p>{title}</p>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  )
}

export { EmptyState }
