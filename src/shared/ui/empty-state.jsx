
/** Nothing here yet: what this place holds and the next step. A quiet icon, no coloured square. */
function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && <span className="empty-icon"><Icon strokeWidth={1.75} aria-hidden="true" /></span>}
      <div className="empty-copy">
        <p className="empty-title">{title}</p>
        {description && <p className="empty-text">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export { EmptyState }
