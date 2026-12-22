// Lesson-day math for a group's weekly track, in Tashkent time. Pure (no React, no `@/`
// imports), so the Convex server can use it too.
import { LESSON_WEEKDAYS } from '../stats/monthlyGoal.js'
import { MONTHLY_GOAL } from '../../config/constants.js'

const OFFSET_MS = MONTHLY_GOAL.TZ_OFFSET_HOURS * 3600000
const DAY_MS = 86400000

/** Tashkent calendar parts of a moment. */
function parts(ms) {
  const d = new Date(ms + OFFSET_MS)
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() }
}

/** ms of `HH:mm` Tashkent time on the given Tashkent calendar day. */
function at(p, time = '14:00') {
  const [hh, mm] = (time || '14:00').split(':').map(Number)
  return Date.UTC(p.y, p.m, p.d, hh || 0, mm || 0) - OFFSET_MS
}

/** Does the group (track `odd`/`even`) have a lesson on the day of `ms`? */
export function isLessonDay(schedule, ms = Date.now()) {
  return (LESSON_WEEKDAYS[schedule] ?? []).includes(parts(ms).wd)
}

/** Start of the group's lesson on the day of `ms` (whether or not it is a lesson day). */
export function lessonStartOn(group, ms = Date.now()) {
  return at(parts(ms), group?.startTime)
}

/** Start of the group's first lesson on a day after the day of `afterMs` — the natural
 * homework deadline: due when the next lesson begins. Null without a weekly track. */
export function nextLessonStart(group, afterMs = Date.now()) {
  const days = LESSON_WEEKDAYS[group?.schedule]
  if (!days) return null
  for (let i = 1; i <= 7; i += 1) {
    const p = parts(afterMs + i * DAY_MS)
    if (days.includes(p.wd)) return at(p, group.startTime)
  }
  return null
}

/** When a held lesson ended by the group's timetable (without one: when it was saved). */
export function lessonEndOf(group, lesson) {
  const saved = new Date(lesson.date).getTime()
  return group.endTime ? lessonStartOn({ startTime: group.endTime }, saved) : saved
}

/** Until when homework can still be given for a held lesson: the next lesson's start. */
export function homeworkOwedUntil(group, lesson) {
  return nextLessonStart(group, new Date(lesson.date).getTime()) ?? lessonEndOf(group, lesson) + 2 * DAY_MS
}

/** `datetime-local` input value (browser local time) for a moment. */
export function toDateTimeLocal(ms) {
  const d = new Date(ms)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
