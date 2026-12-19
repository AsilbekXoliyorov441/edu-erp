import { query, mutation } from './_generated/server'
import { v, ConvexError } from 'convex/values'
import { getScope, getScopedGroups, requireGroupOwner } from './lib/scoping'
import { cleanHomeworkContent, insertHomework } from './homework'
import { nextLessonStart } from '../src/shared/lib/schedule/index.js'

/** The teacher's homework bank (see `homeworkTemplates` / `homeworkPlans` in the schema):
 * keep homework to reuse, hand any of it — or any homework already given to one group — to
 * another group's lesson, now or on a lesson that hasn't happened yet. */

const contentArgs = {
  title: v.string(),
  task: v.string(),
  criteria: v.optional(v.string()),
  mode: v.optional(v.union(v.literal('code'), v.literal('files'))),
  language: v.optional(v.string()),
  exercises: v.optional(v.array(v.object({ text: v.string(), solution: v.optional(v.string()) }))),
  maxCoins: v.number(),
}

const pickContent = (d) => ({
  title: d.title,
  task: d.task,
  criteria: d.criteria ?? '',
  mode: d.mode ?? 'files',
  language: d.language,
  exercises: d.exercises ?? [],
  maxCoins: d.maxCoins,
})

async function requireTeacher(ctx, token) {
  const scope = await getScope(ctx, token)
  if (scope.platformAdmin || scope.session.role !== 'teacher') throw new ConvexError("O'qituvchi huquqi talab qilinadi")
  return scope.session
}

/** Teacher: the bank, every homework given in their groups (newest first) and pending plans. */
export const list = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const session = await requireTeacher(ctx, token)
    const groups = await getScopedGroups(ctx, token)
    const groupName = new Map(groups.map((g) => [g._id, g.name]))

    const templates = await ctx.db
      .query('homeworkTemplates')
      .withIndex('by_teacher', (q) => q.eq('teacherId', session.userId))
      .order('desc')
      .collect()

    const given = []
    const plans = []
    for (const g of groups) {
      const hws = await ctx.db
        .query('homeworks')
        .withIndex('by_group', (q) => q.eq('groupId', g._id))
        .order('desc')
        .take(60)
      for (const h of hws) {
        const lesson = await ctx.db.get(h.lessonId)
        given.push({ id: h._id, groupId: g._id, groupName: g.name, lessonNumber: lesson?.lessonNumber ?? null, dueAt: h.dueAt, createdAt: h.createdAt, ...pickContent(h) })
      }
      const ps = await ctx.db
        .query('homeworkPlans')
        .withIndex('by_group', (q) => q.eq('groupId', g._id))
        .collect()
      for (const p of ps) plans.push({ id: p._id, groupId: g._id, groupName: groupName.get(g._id), lessonNumber: p.lessonNumber, ...pickContent(p) })
    }
    given.sort((a, b) => b.createdAt - a.createdAt)
    plans.sort((a, b) => a.groupName.localeCompare(b.groupName) || a.lessonNumber - b.lessonNumber)

    return {
      templates: templates.map((t) => ({ id: t._id, createdAt: t.createdAt, ...pickContent(t) })),
      given,
      plans,
    }
  },
})

/** Teacher: adds homework to the bank, or edits one (`id`). */
export const saveTemplate = mutation({
  args: { token: v.string(), id: v.optional(v.id('homeworkTemplates')), ...contentArgs },
  handler: async (ctx, { token, id, ...fields }) => {
    const session = await requireTeacher(ctx, token)
    const content = cleanHomeworkContent(fields)
    if (id) {
      const t = await ctx.db.get(id)
      if (!t || t.teacherId !== session.userId) throw new ConvexError('Vazifa topilmadi')
      await ctx.db.replace(id, { teacherId: session.userId, ...content, createdAt: t.createdAt })
      return id
    }
    return await ctx.db.insert('homeworkTemplates', { teacherId: session.userId, ...content, createdAt: Date.now() })
  },
})

export const removeTemplate = mutation({
  args: { token: v.string(), id: v.id('homeworkTemplates') },
  handler: async (ctx, { token, id }) => {
    const session = await requireTeacher(ctx, token)
    const t = await ctx.db.get(id)
    if (!t || t.teacherId !== session.userId) throw new ConvexError('Vazifa topilmadi')
    await ctx.db.delete(id)
  },
})

/** Teacher: gives homework (from the bank or one already given elsewhere) to a group's lesson.
 * Lesson already held → handed out now (due: `dueAt`, or when the next lesson starts).
 * Lesson still ahead → planned, handed out automatically once that lesson is saved. */
export const assign = mutation({
  args: {
    token: v.string(),
    templateId: v.optional(v.id('homeworkTemplates')),
    homeworkId: v.optional(v.id('homeworks')),
    groupId: v.id('groups'),
    lessonNumber: v.number(),
    dueAt: v.optional(v.number()),
  },
  handler: async (ctx, { token, templateId, homeworkId, groupId, lessonNumber, dueAt }) => {
    const session = await requireGroupOwner(ctx, token, groupId)
    let source = null
    if (templateId) {
      source = await ctx.db.get(templateId)
      if (source && source.teacherId !== session.userId) source = null
    } else if (homeworkId) {
      source = await ctx.db.get(homeworkId)
      if (source) await requireGroupOwner(ctx, token, source.groupId)
    }
    if (!source) throw new ConvexError('Vazifa topilmadi')
    if (!Number.isInteger(lessonNumber) || lessonNumber < 1 || lessonNumber > 1000) throw new ConvexError("Dars raqami noto'g'ri")
    const content = cleanHomeworkContent(pickContent(source))
    const group = await ctx.db.get(groupId)

    const lessons = await ctx.db
      .query('lessons')
      .withIndex('by_group', (q) => q.eq('groupId', groupId))
      .collect()
    const lesson = lessons.find((l) => l.lessonNumber === lessonNumber)
    if (lesson) {
      const due = dueAt ?? nextLessonStart(group, Math.max(Date.now(), new Date(lesson.date).getTime())) ?? Date.now() + 2 * 86400000
      await insertHomework(ctx, { groupId, lesson, teacherId: session.userId, content, dueAt: due })
      return { status: 'given', lessonNumber }
    }
    const latest = lessons.reduce((m, l) => Math.max(m, l.lessonNumber), 0)
    if (lessonNumber <= latest) throw new ConvexError(`${group.name} guruhida ${lessonNumber}-dars yo'q (o'chirilgan)`)

    const planned = await ctx.db
      .query('homeworkPlans')
      .withIndex('by_group', (q) => q.eq('groupId', groupId))
      .collect()
    if (planned.some((p) => p.lessonNumber === lessonNumber)) {
      throw new ConvexError(`${lessonNumber}-darsga vazifa allaqachon rejalashtirilgan`)
    }
    await ctx.db.insert('homeworkPlans', { teacherId: session.userId, groupId, lessonNumber, ...content, createdAt: Date.now() })
    return { status: 'planned', lessonNumber }
  },
})

export const removePlan = mutation({
  args: { token: v.string(), id: v.id('homeworkPlans') },
  handler: async (ctx, { token, id }) => {
    const plan = await ctx.db.get(id)
    if (!plan) return
    await requireGroupOwner(ctx, token, plan.groupId)
    await ctx.db.delete(id)
  },
})

/** Called by `lessons.saveSession`: hands out the homework planned for this lesson, if any. */
export async function applyHomeworkPlan(ctx, group, lesson) {
  const plans = await ctx.db
    .query('homeworkPlans')
    .withIndex('by_group', (q) => q.eq('groupId', group._id))
    .collect()
  const plan = plans.find((p) => p.lessonNumber === lesson.lessonNumber)
  if (!plan) return null
  const due = nextLessonStart(group, Date.now()) ?? Date.now() + 2 * 86400000
  try {
    await insertHomework(ctx, { groupId: group._id, lesson, teacherId: plan.teacherId, content: cleanHomeworkContent(pickContent(plan)), dueAt: due })
  } catch {
    return null // e.g. homework already given on this lesson: keep the lesson save, drop nothing
  }
  await ctx.db.delete(plan._id)
  return plan.title
}
