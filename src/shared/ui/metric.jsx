import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'


/** A thin bar that says how full something is; the number beside it is the truth. */
export function Bar({ value }) {
  const pct = Math.max(0, Math.min(100, value ?? 0))
  return (
    <div  aria-hidden="true">
      <div
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}



/** One figure, what it is, and what it is next to: the change, a bar, or a link. A coloured icon bubble says which kind it is. */
export function Kpi({ label, value, unit, note, delta, bar, barTone, to, icon: Icon }) {
  const body = (
    <>
      <span>
        {Icon && (
          <span>
            <Icon  strokeWidth={2} aria-hidden="true" />
          </span>
        )}
        <span>{label}</span>
      </span>
      <span>
        <span>{value}</span>
        {unit && <span>{unit}</span>}
        {delta != null && delta !== 0 && (
          <span>
            {delta > 0 ? <ArrowUpRight /> : <ArrowDownRight />}
            {Math.abs(delta)}%
          </span>
        )}
      </span>
      {bar != null && <Bar value={bar} tone={barTone} />}
      {note && <span>{note}</span>}
    </>
  )
    return to ? (
    <Link to={to}>
      {body}
    </Link>
  ) : (
    <div>{body}</div>
  )
}
