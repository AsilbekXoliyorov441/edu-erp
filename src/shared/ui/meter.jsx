


/** A single-ratio-against-a-limit meter (e.g. "% of policy cap used"). Severity is
 * derived from `percent` alone: <75% good, 75-100% warning, >=100% over the limit. */
export function Meter({ percent, label }) {
  const clamped = Math.max(0, Math.min(percent, 100))

  return (
    <div>
      {label && (
        <div>
          <span>{label}</span>
          <span>{Math.round(percent)}%</span>
        </div>
      )}
      <div>
        <div
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}
