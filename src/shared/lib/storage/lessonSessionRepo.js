import { getDayKey } from '@/shared/lib/stats/monthlyGoal.js'

/** An open lesson session survives leaving the group page (and a reload) until the teacher
 * closes it. One per group, in localStorage:
 *   { date, quizId, existing, lessonId, draft, startedAt }
 * PDP runs one lesson per day, so a session whose attendance was never saved is dropped once
 * its day is over; after attendance is saved it stays until coins are saved or it is closed. */
const key = (groupId) => `lesson-session:${groupId}`

export const lessonSessionRepo = {
  load(groupId) {
    try {
      const s = JSON.parse(localStorage.getItem(key(groupId)) ?? 'null')
      if (!s?.date) return null
      if (!s.lessonId && getDayKey(s.startedAt) !== getDayKey()) {
        localStorage.removeItem(key(groupId))
        return null
      }
      return s
    } catch {
      return null
    }
  },
  save(groupId, patch) {
    try {
      const prev = JSON.parse(localStorage.getItem(key(groupId)) ?? 'null') ?? { startedAt: Date.now() }
      localStorage.setItem(key(groupId), JSON.stringify({ ...prev, ...patch }))
    } catch {
      /* storage full or blocked: the session just won't survive navigation */
    }
  },
  clear(groupId) {
    try {
      localStorage.removeItem(key(groupId))
    } catch {
      /* ignore */
    }
  },
}
