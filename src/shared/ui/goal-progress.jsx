import { MONTHLY_GOAL } from '@/shared/config/constants'

/** Progress bar for the monthly coin goal, with ticks marking the half line (50%) and the goal line (70%). `tone`
 * defaults to one derived from `percent` alone (fine for closed months); live views pass
 * `getProgressTone(progress)` so mid-month pace decides the color. */
export function GoalProgressBar({ percent }) {
  const clamped = Math.max(0, Math.min(percent, 100))

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        style={{ width: `${clamped}%` }}
      />
      <div
        style={{ left: `${MONTHLY_GOAL.HALF_PERCENT}%` }}
        title={`${MONTHLY_GOAL.HALF_PERCENT}% va undan yuqori — yarmi saqlanadi`}
      />
      <div
        style={{ left: `${MONTHLY_GOAL.PERCENT}%` }}
        title={`${MONTHLY_GOAL.PERCENT}% — hammasi saqlanadi`}
      />
    </div>
  )
}

/** Thin bar over the three outcome zones (<50% burns, 50–70% half kept, 70%+ all kept),
 * with the student's progress as a blue fill — for tables and lists. */
export function GoalZoneTrack({ percent }) {
  const clamped = Math.max(0, Math.min(percent, 100))
  const half = MONTHLY_GOAL.HALF_PERCENT
  const goal = MONTHLY_GOAL.PERCENT
  return (
    <div>
      <div>
        <div  style={{ width: `${half}%` }} />
        <div  style={{ width: `${goal - half}%` }} />
        <div />
      </div>
      <div  style={{ width: `${clamped}%` }} />
      <div  style={{ left: `${half}%` }} />
      <div  style={{ left: `${goal}%` }} />
    </div>
  )
}

/** Compact "64%" + zone track, for tables and lists. `progress` null → no lessons yet. */
export function GoalProgressInline({ progress }) {
  if (!progress || progress.possible === 0) {
    return <span>Dars yo'q</span>
  }
  return (
    <div
      title={`${progress.earned} / ${progress.possible} coin (${progress.totalLessons} ta dars)`}
    >
      <GoalZoneTrack percent={progress.percent} />
      <span>
        {Math.round(progress.percent)}%
      </span>
    </div>
  )
}
