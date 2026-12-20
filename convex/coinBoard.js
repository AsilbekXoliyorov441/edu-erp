import { query } from './_generated/server'
import { v } from 'convex/values'
import { getScope, getScopedGroups, getStudentsInGroups, maskGhost } from './lib/scoping'
import { STUDENT_STATUS } from '../src/shared/config/constants'

const TZ_MS = 5 * 3600000
const TOP = 10

/** Start of this calendar month / week (Monday) in Tashkent, as an ISO string. */
function periodStart(period, now = Date.now()) {
  const d = new Date(now + TZ_MS)
  const y = d.getUTCFullYear()
  const m = d.getUTCMonth()
  const day = d.getUTCDate()
  const start = period === 'week' ? Date.UTC(y, m, day - ((d.getUTCDay() + 6) % 7)) : Date.UTC(y, m, 1)
  return new Date(start - TZ_MS).toISOString()
}

/** Who earned the most coins this month or this week, among the students the caller sees
 * (a student: their center's groups that their teacher has). Top 10, plus the caller's own
 * place when they are a student outside it. */
export const top = query({
  args: { token: v.string(), period: v.union(v.literal('month'), v.literal('week')) },
  handler: async (ctx, { token, period }) => {
    const scope = await getScope(ctx, token)
    if (scope.platformAdmin) return { period, rows: [], me: null }
    const groups = await getScopedGroups(ctx, token)
    const groupName = new Map(groups.map((g) => [g._id, g.name]))
    const viewer = scope.session.role === 'student' ? scope.session.userId : null
    const students = (await getStudentsInGroups(ctx, groups.map((g) => g._id)))
      .filter((s) => s.status === STUDENT_STATUS.ACTIVE && (!s.ghost || s._id === viewer))
      .map((s) => maskGhost(s, viewer))
    const byId = new Map(students.map((s) => [s._id, s]))

    const entries = await ctx.db
      .query('coinEntries')
      .withIndex('by_given_at', (q) => q.gte('givenAt', periodStart(period)))
      .collect()
    const coins = new Map()
    for (const e of entries) if (byId.has(e.studentId)) coins.set(e.studentId, (coins.get(e.studentId) ?? 0) + e.value)

    const ranked = [...coins.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id, total], i) => ({ rank: i + 1, studentId: id, name: byId.get(id).fullName, avatar: byId.get(id).avatar ?? null, groupName: groupName.get(byId.get(id).groupId) ?? '—', coins: total }))

    const selfId = viewer
    const mine = selfId ? ranked.find((r) => r.studentId === selfId) : null
    return { period, rows: ranked.slice(0, TOP), me: mine && mine.rank > TOP ? mine : null }
  },
})
