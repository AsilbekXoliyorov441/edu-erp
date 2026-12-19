import { useMemo, useState } from 'react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { LESSON_WEEKDAYS, getDayKey, getMonthKey, getGroupSchedule } from '@/shared/lib/stats/monthlyGoal'
import { formatDayKey, formatUzMonthYear } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'

const WEEKDAY_LABELS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']

function shiftMonth(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

function dayKeyOf(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** Month calendar of a group's lesson days: graded days (a lesson exists — can't be picked
 * again), missed lesson days (on the group's weekly track, in the past, never graded) and
 * the rest. Future days can't be picked. */
export function LessonCalendar({ group, lessons, selected, onSelect }) {
  const groupSchedule = group?.schedule
  const todayKey = getDayKey()
  const [month, setMonth] = useState(() => (selected ? selected.slice(0, 7) : getMonthKey()))

  const { countByDay, weekdays, startKey } = useMemo(() => {
    const counts = new Map()
    lessons.forEach((l) => {
      const key = getDayKey(l.date)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    })
    const keys = [...counts.keys()].sort()
    return {
      countByDay: counts,
      weekdays: LESSON_WEEKDAYS[getGroupSchedule({ schedule: groupSchedule }, lessons)],
      startKey: keys[0] ?? null,
    }
  }, [groupSchedule, lessons])

  const [year, mon] = month.split('-').map(Number)
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate()
  const leading = (new Date(Date.UTC(year, mon - 1, 1)).getUTCDay() + 6) % 7

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1
    const key = dayKeyOf(year, mon, day)
    const weekday = new Date(Date.UTC(year, mon - 1, day)).getUTCDay()
    const count = countByDay.get(key) ?? 0
    const lessonDay = weekdays.includes(weekday)
    const past = key < todayKey
    let status = 'off'
    if (count > 0) status = 'graded'
    else if (key > todayKey) status = lessonDay ? 'upcoming' : 'future'
    else if (lessonDay && past && startKey && key >= startKey) status = 'missed'
    else if (lessonDay) status = 'lesson'
    return { day, key, count, status, isToday: key === todayKey }
  })

  const graded = days.filter((d) => d.status === 'graded').length
  const missed = days.filter((d) => d.status === 'missed')
  const canGoNext = month < getMonthKey()

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMonth((m) => shiftMonth(m, -1))}
          aria-label="Oldingi oy"
          className="flex size-9 cursor-pointer items-center justify-center rounded-lg hover:bg-raised"
        >
          <ChevronLeft className="size-4" />
        </button>
        <p className="text-sm font-semibold text-fg">{formatUzMonthYear(year, mon - 1)}</p>
        <button
          type="button"
          onClick={() => setMonth((m) => shiftMonth(m, 1))}
          disabled={!canGoNext}
          aria-label="Keyingi oy"
          className="flex size-9 cursor-pointer items-center justify-center rounded-lg hover:bg-raised disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAY_LABELS.map((w) => (
          <span key={w} className="pb-1 text-2xs font-semibold text-muted">
            {w}
          </span>
        ))}
        {Array.from({ length: leading }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {days.map((d) => {
          const isSelected = d.key === selected
          const disabled = d.status === 'graded' || d.status === 'future' || d.status === 'upcoming'
          return (
            <button
              key={d.key}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(d.key)}
              title={
                d.status === 'graded'
                  ? d.count > 1
                    ? `Bu kunda ${d.count} ta dars yozilgan — ortiqchasini "Darslar" bo'limidan o'chiring`
                    : 'Baholangan'
                  : d.status === 'missed'
                    ? "Dars kuni — baholanmagan"
                    : undefined
              }
              className={cn(
                'relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm font-semibold transition-colors',
                d.status === 'graded' && 'cursor-not-allowed bg-accent-soft text-accent',
                d.status === 'missed' && 'cursor-pointer bg-danger-soft text-danger ring-1 ring-danger/40 hover:bg-danger-soft',
                d.status === 'lesson' && 'cursor-pointer bg-raised text-fg hover:bg-raised',
                d.status === 'off' && 'cursor-pointer text-muted hover:bg-raised',
                d.status === 'upcoming' && 'cursor-not-allowed border border-dashed border-line-strong text-muted',
                d.status === 'future' && 'cursor-not-allowed text-muted/40',
                d.isToday && 'outline-2 outline-offset-1 outline-accent',
                isSelected && 'bg-accent text-on-accent ring-2 ring-accent/40 hover:bg-accent',
              )}
            >
              {d.day}
              {d.status === 'graded' && <Check className="absolute right-0.5 bottom-0.5 size-3" strokeWidth={3} />}
              {d.count > 1 && (
                <span className="absolute -top-1.5 -right-1.5 rounded-full bg-danger px-1 text-2xs leading-4 font-semibold text-on-accent">
                  {d.count}×
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-accent-soft" /> Baholangan
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-danger-soft ring-1 ring-danger/40" /> Qoldirilgan dars kuni
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-raised" /> Dars kuni
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-accent" /> Tanlangan
        </span>
      </div>

      <div className="rounded-xl bg-raised px-3 py-2.5 text-sm">
        <p className="font-medium text-fg">
          Bu oy: <span className="text-accent">{graded} ta dars baholangan</span>
          {missed.length > 0 && (
            <>
              {' • '}
              <span className="text-danger">{missed.length} ta dars kuni qoldirilgan</span>
            </>
          )}
        </p>
        {missed.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {missed.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => onSelect(d.key)}
                className={cn(
                  'cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold',
                  d.key === selected
                    ? 'bg-accent text-on-accent'
                    : 'bg-surface text-danger ring-1 ring-danger/40 hover:bg-danger-soft',
                )}
              >
                {formatDayKey(d.key)}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
