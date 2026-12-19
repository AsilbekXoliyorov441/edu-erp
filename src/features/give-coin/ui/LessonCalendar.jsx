import { useMemo, useState } from 'react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { LESSON_WEEKDAYS, getDayKey, getMonthKey, getGroupSchedule } from '@/shared/lib/stats/monthlyGoal'
import { formatDayKey, formatUzMonthYear } from '@/shared/lib/date'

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
    <div>
      <div>
        <button
          type="button"
          onClick={() => setMonth((m) => shiftMonth(m, -1))}
          aria-label="Oldingi oy"
        >
          <ChevronLeft />
        </button>
        <p>{formatUzMonthYear(year, mon - 1)}</p>
        <button
          type="button"
          onClick={() => setMonth((m) => shiftMonth(m, 1))}
          disabled={!canGoNext}
          aria-label="Keyingi oy"
        >
          <ChevronRight />
        </button>
      </div>

      <div>
        {WEEKDAY_LABELS.map((w) => (
          <span key={w}>
            {w}
          </span>
        ))}
        {Array.from({ length: leading }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {days.map((d) => {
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
            >
              {d.day}
              {d.status === 'graded' && <Check  strokeWidth={3} />}
              {d.count > 1 && (
                <span>
                  {d.count}×
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div>
        <span>
          <span /> Baholangan
        </span>
        <span>
          <span /> Qoldirilgan dars kuni
        </span>
        <span>
          <span /> Dars kuni
        </span>
        <span>
          <span /> Tanlangan
        </span>
      </div>

      <div>
        <p>
          Bu oy: <span>{graded} ta dars baholangan</span>
          {missed.length > 0 && (
            <>
              {' • '}
              <span>{missed.length} ta dars kuni qoldirilgan</span>
            </>
          )}
        </p>
        {missed.length > 0 && (
          <div>
            {missed.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => onSelect(d.key)}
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
