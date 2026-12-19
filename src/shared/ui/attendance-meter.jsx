


/** `percent` is the attendance rate (0-100). Pass `null` when nothing has been tracked yet —
 * renders a neutral "ma'lumot yo'q" state instead of a misleading 0%. */
export function AttendanceMeter({ percent, label }) {
  if (percent === null || percent === undefined) {
    return (
      <div>
        {label && <span>{label}</span>}
        <div>
          <div />
          <span>Ma'lumot yo'q</span>
        </div>
      </div>
    )
  }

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
