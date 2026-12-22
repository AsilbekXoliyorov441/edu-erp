import { query, mutation } from './_generated/server'
import { v, ConvexError } from 'convex/values'
import { collectByGroups, collectByStudents, getScopedGroupIdSet, requireGroupOwner, requireLessonOwner } from './lib/scoping'
import { COIN_CATEGORY_LIST, LESSONS_PER_MONTH } from '../src/shared/config/constants'
import { getDayKey } from '../src/shared/lib/stats/monthlyGoal.js'
import { refreshStudentStats } from './lib/studentStats'
import { removeHomeworkOfLessons } from './homework'
import { queuePdpSync } from './pdpSync'
import { applyHomeworkPlan } from './homeworkBank'
import { queueHomeworkReminder } from './homeworkTelegram'

const CATEGORY_MAX = Object.fromEntries(COIN_CATEGORY_LIST.map((c) => [c.key, c.max]))

export const list = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const groupIdSet = await getScopedGroupIdSet(ctx, token)
    return await collectByGroups(ctx, 'lessons', groupIdSet)
  },
})

/** Atomically creates the lesson + every non-zero coin entry/transaction for it.
 * `nextLessonNumber`/`monthIndex` are computed here (not trusted from the client) so two
 * concurrent sessions for the same group can't collide on the same lesson number. */
export const saveSession = mutation({
  args: {
    token: v.string(),
    groupId: v.id('groups'),
    scores: v.array(v.object({ studentId: v.id('students'), category: v.string(), value: v.number() })),
    attendance: v.array(
      v.object({
        studentId: v.id('students'),
        status: v.union(v.literal('present'), v.literal('late'), v.literal('absent')),
        reason: v.optional(v.string()),
      })
    ),
    date: v.string(),
  },
  handler: async (ctx, { token, groupId, scores, attendance, date }) => {
    await requireGroupOwner(ctx, token, groupId)

    const groupLessons = await ctx.db
      .query('lessons')
      .withIndex('by_group', (q) => q.eq('groupId', groupId))
      .collect()
    // One lesson per group per day: re-grading an already graded day would double its coins.
    const dayKey = getDayKey(date)
    if (groupLessons.some((l) => getDayKey(l.date) === dayKey)) {
      throw new ConvexError("Bu sana uchun dars allaqachon baholangan. Boshqa kunni tanlang.")
    }
    const lessonNumber = groupLessons.length ? Math.max(...groupLessons.map((l) => l.lessonNumber)) + 1 : 1
    const monthIndex = Math.ceil(lessonNumber / LESSONS_PER_MONTH)
    const lessonId = await ctx.db.insert('lessons', { groupId, date, lessonNumber, monthIndex })

    let entriesCount = 0
    let coinsGiven = 0

    for (const score of scores) {
      const maxValue = CATEGORY_MAX[score.category]
      if (maxValue === undefined) continue
      const value = Math.max(0, Math.min(score.value, maxValue))
      if (value <= 0) continue

      const entryId = await ctx.db.insert('coinEntries', {
        studentId: score.studentId,
        lessonId,
        category: score.category,
        value,
        maxValue,
        givenAt: date,
      })
      await ctx.db.insert('transactions', {
        studentId: score.studentId,
        type: 'coin_given',
        amount: value,
        relatedEntryId: entryId,
        timestamp: date,
      })
      entriesCount += 1
      coinsGiven += value
    }

    let presentCount = 0
    let lateCount = 0
    let absentCount = 0

    for (const record of attendance) {
      const reason = record.status === 'absent' ? record.reason?.trim().slice(0, 300) : undefined
      await ctx.db.insert('attendance', {
        lessonId,
        studentId: record.studentId,
        status: record.status,
        ...(reason ? { reason } : {}),
      })
      if (record.status === 'present') presentCount += 1
      else if (record.status === 'late') lateCount += 1
      else if (record.status === 'absent') absentCount += 1
    }

    await refreshStudentStats(ctx, scores.map((s) => s.studentId))

    const pdpQueued = await queuePdpSync(ctx, { lessonId, groupId })
    const plannedHomework = await applyHomeworkPlan(ctx, await ctx.db.get(groupId), await ctx.db.get(lessonId))
    if (!plannedHomework) await queueHomeworkReminder(ctx, await ctx.db.get(groupId), await ctx.db.get(lessonId))

    return { lessonId, lessonNumber, monthIndex, entriesCount, coinsGiven, presentCount, lateCount, absentCount, pdpQueued, plannedHomework }
  },
})

/** Second step of a lesson: its coins, saved apart from attendance (which `saveSession`
 * already wrote and mirrored to PDP). Replaces the teacher-given coins of the lesson, so
 * saving again never doubles them; AI-given homework coins are left alone when `keep` names
 * that category. Absent students get nothing. */
export const saveScores = mutation({
  args: {
    token: v.string(),
    lessonId: v.id('lessons'),
    scores: v.array(v.object({ studentId: v.id('students'), category: v.string(), value: v.number() })),
    keep: v.optional(v.string()),
  },
  handler: async (ctx, { token, lessonId, scores, keep }) => {
    await requireLessonOwner(ctx, token, lessonId)
    const lesson = await ctx.db.get(lessonId)
    const absent = new Set(
      (await ctx.db.query('attendance').withIndex('by_lesson', (q) => q.eq('lessonId', lessonId)).collect())
        .filter((a) => a.status === 'absent')
        .map((a) => a.studentId),
    )

    const old = (await ctx.db.query('coinEntries').withIndex('by_lesson', (q) => q.eq('lessonId', lessonId)).collect()).filter(
      (e) => e.category !== keep,
    )
    const touched = new Set(old.map((e) => e.studentId))
    if (old.length) {
      const oldIds = new Set(old.map((e) => e._id))
      const txns = await collectByStudents(ctx, 'transactions', touched)
      for (const t of txns) if (t.relatedEntryId && oldIds.has(t.relatedEntryId)) await ctx.db.delete(t._id)
      for (const e of old) await ctx.db.delete(e._id)
    }

    let entriesCount = 0
    let coinsGiven = 0
    for (const score of scores) {
      const maxValue = CATEGORY_MAX[score.category]
      if (maxValue === undefined || score.category === keep || absent.has(score.studentId)) continue
      const value = Math.max(0, Math.min(score.value, maxValue))
      if (value <= 0) continue
      const entryId = await ctx.db.insert('coinEntries', {
        studentId: score.studentId,
        lessonId,
        category: score.category,
        value,
        maxValue,
        givenAt: lesson.date,
      })
      await ctx.db.insert('transactions', {
        studentId: score.studentId,
        type: 'coin_given',
        amount: value,
        relatedEntryId: entryId,
        timestamp: lesson.date,
      })
      touched.add(score.studentId)
      entriesCount += 1
      coinsGiven += value
    }

    await refreshStudentStats(ctx, [...touched])
    return { lessonId, lessonNumber: lesson.lessonNumber, entriesCount, coinsGiven }
  },
})

/** Deletes one or many lessons together with their coin entries, transactions, and attendance. */
export const removeCascade = mutation({
  args: { token: v.string(), ids: v.array(v.id('lessons')) },
  handler: async (ctx, { token, ids }) => {
    for (const id of ids) await requireLessonOwner(ctx, token, id)
    const lessonIdSet = new Set(ids)

    const byLesson = (table) =>
      Promise.all(
        [...lessonIdSet].map((lessonId) =>
          ctx.db
            .query(table)
            .withIndex('by_lesson', (q) => q.eq('lessonId', lessonId))
            .collect(),
        ),
      ).then((rows) => rows.flat())

    const entriesToDelete = await byLesson('coinEntries')
    const entryIdSet = new Set(entriesToDelete.map((e) => e._id))

    const affectedStudentIds = new Set(entriesToDelete.map((e) => e.studentId))
    const studentTransactions = await collectByStudents(ctx, 'transactions', affectedStudentIds)
    const transactionsToDelete = studentTransactions.filter((t) => t.relatedEntryId && entryIdSet.has(t.relatedEntryId))

    const attendanceToDelete = await byLesson('attendance')
    // PDP itself is left alone: a lesson finished there can't be undone from here.
    const pdpSyncsToDelete = await byLesson('pdpSyncs')

    for (const txn of transactionsToDelete) await ctx.db.delete(txn._id)
    for (const entry of entriesToDelete) await ctx.db.delete(entry._id)
    for (const record of attendanceToDelete) await ctx.db.delete(record._id)
    for (const row of pdpSyncsToDelete) await ctx.db.delete(row._id)
    await removeHomeworkOfLessons(ctx, ids)
    for (const lessonId of ids) await ctx.db.delete(lessonId)
    await refreshStudentStats(ctx, [...affectedStudentIds])
  },
})
