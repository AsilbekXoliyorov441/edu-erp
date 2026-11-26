/* global process */
import { internalAction, internalMutation, internalQuery, query } from './_generated/server'
import { internal } from './_generated/api'
import { v } from 'convex/values'
import { requireLessonOwner } from './lib/scoping'
import { getDayKey } from '../src/shared/lib/stats/monthlyGoal.js'

/** Mirrors a lesson saved in edu-erp to PDP (app.pdp.uz), the way a mentor does it by hand:
 * start the lesson, mark each student, write "sababsiz" in "Sabab" for absentees, finish.
 *
 * PDP login needs reCAPTCHA, so the server can't log in. A script on the teacher's computer
 * (~/.pdp-sync) logs in with headless Chrome and keeps `PDP_TOKEN` in the Convex env fresh
 * (access tokens live 7 days). */

const API = 'https://adminapi.pdp.uz/api/'
/** Written when the teacher left the reason empty. */
const ABSENT_REASON = 'sababsiz'
const MAX_ATTEMPTS = 3

class PdpError extends Error {}

function tokenExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return payload.exp * 1000
  } catch {
    return 0
  }
}

async function pdp(token, method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'Accept-Language': 'uz',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    // non-JSON error page
  }
  if (res.status === 401 || res.status === 403) throw new PdpError('PDP tokeni eskirgan — qayta kirish kerak')
  if (!res.ok || json?.success === false) {
    const msg = json?.errors?.map((e) => e.errorMsg).join('; ') || json?.message || `HTTP ${res.status}`
    throw new PdpError(`PDP ${method} ${path.split('?')[0]}: ${msg}`)
  }
  return json?.data
}

/** Called from `lessons.saveSession` right after the lesson is written. */
export async function queuePdpSync(ctx, { lessonId, groupId }) {
  const group = await ctx.db.get(groupId)
  if (!group?.pdpGroupId) return false
  await ctx.db.insert('pdpSyncs', { lessonId, groupId, status: 'pending', attempts: 0, updatedAt: Date.now() })
  await ctx.scheduler.runAfter(0, internal.pdpSync.syncLesson, { lessonId })
  return true
}

/** The teacher's view of one lesson's PDP mirror (null = this group isn't linked to PDP). */
export const forLesson = query({
  args: { token: v.string(), lessonId: v.id('lessons') },
  handler: async (ctx, { token, lessonId }) => {
    await requireLessonOwner(ctx, token, lessonId)
    const row = await ctx.db
      .query('pdpSyncs')
      .withIndex('by_lesson', (q) => q.eq('lessonId', lessonId))
      .unique()
    return row ? { status: row.status, message: row.message ?? null } : null
  },
})

export const loadLesson = internalQuery({
  args: { lessonId: v.id('lessons') },
  handler: async (ctx, { lessonId }) => {
    const lesson = await ctx.db.get(lessonId)
    if (!lesson) return null
    const group = await ctx.db.get(lesson.groupId)
    const sync = await ctx.db
      .query('pdpSyncs')
      .withIndex('by_lesson', (q) => q.eq('lessonId', lessonId))
      .unique()
    const records = await ctx.db
      .query('attendance')
      .withIndex('by_lesson', (q) => q.eq('lessonId', lessonId))
      .collect()
    const attendance = []
    for (const r of records) {
      const student = await ctx.db.get(r.studentId)
      attendance.push({
        name: student?.fullName ?? '?',
        pdpStudentId: student?.pdpStudentId ?? null,
        status: r.status,
        reason: r.reason ?? null,
      })
    }
    return { date: lesson.date, pdpGroupId: group?.pdpGroupId ?? null, sync, attendance }
  },
})

export const record = internalMutation({
  args: {
    lessonId: v.id('lessons'),
    status: v.union(v.literal('pending'), v.literal('done'), v.literal('skipped'), v.literal('error')),
    message: v.optional(v.string()),
    pdpLessonId: v.optional(v.string()),
    attempt: v.optional(v.boolean()),
  },
  handler: async (ctx, { lessonId, status, message, pdpLessonId, attempt }) => {
    const row = await ctx.db
      .query('pdpSyncs')
      .withIndex('by_lesson', (q) => q.eq('lessonId', lessonId))
      .unique()
    if (!row) return
    await ctx.db.patch(row._id, {
      status,
      message,
      ...(pdpLessonId ? { pdpLessonId } : {}),
      attempts: row.attempts + (attempt ? 1 : 0),
      updatedAt: Date.now(),
    })
  },
})

const lessonsOf = (dashboard) => [...(dashboard?.lessons?.options ?? [])].sort((a, b) => a.orderIndex - b.orderIndex)

export const syncLesson = internalAction({
  args: { lessonId: v.id('lessons') },
  handler: async (ctx, { lessonId }) => {
    const data = await ctx.runQuery(internal.pdpSync.loadLesson, { lessonId })
    if (!data?.sync || !data.pdpGroupId || data.sync.status === 'done' || data.sync.status === 'skipped') return
    await ctx.runMutation(internal.pdpSync.record, { lessonId, status: 'pending', attempt: true })

    try {
      const result = await mirror(data)
      await ctx.runMutation(internal.pdpSync.record, { lessonId, ...result })
    } catch (e) {
      const message = e instanceof PdpError ? e.message : `Kutilmagan xato: ${e?.message ?? e}`
      const attempts = data.sync.attempts + 1
      const retry = !(e instanceof PdpError && /token/i.test(message)) && attempts < MAX_ATTEMPTS
      await ctx.runMutation(internal.pdpSync.record, {
        lessonId,
        status: retry ? 'pending' : 'error',
        message: retry ? `${message} — qayta urinilmoqda` : message,
      })
      if (retry) await ctx.scheduler.runAfter(60_000 * attempts, internal.pdpSync.syncLesson, { lessonId })
    }
  },
})

async function mirror({ date, pdpGroupId, attendance }) {
  const token = process.env.PDP_TOKEN
  if (!token) throw new PdpError("PDP_TOKEN o'rnatilmagan")
  if (tokenExpiry(token) < Date.now()) throw new PdpError('PDP tokeni eskirgan — qayta kirish kerak')

  const day = getDayKey(date)
  let dash = await pdp(token, 'GET', `education/v1/time-table/dashboard?groupId=${pdpGroupId}`)
  const timeTableId = dash?.timeTable?.value
  if (!timeTableId) throw new PdpError('PDP: guruhning joriy jadvali topilmadi')

  let lessons = lessonsOf(dash)
  let current = lessons.find((l) => l.status === 'STARTED')
  if (!current) {
    const doneToday = lessons.find((l) => l.status === 'COMPLETED' && l.lessonDateStr === day)
    if (doneToday) return { status: 'skipped', message: `PDP'da ${doneToday.name} bugun allaqachon o'tkazilgan` }
    const next = lessons.find((l) => l.status === 'NOT_LEARNED')
    if (!next) throw new PdpError("PDP: bu jadvalda o'tilmagan dars qolmagan")
    // PDP stores lesson days as UTC midnight.
    dash = await pdp(token, 'POST', 'education/v1/lesson/play', {
      contentId: next.lessonContentId,
      date: Date.parse(`${day}T00:00:00Z`),
      timeTableId,
    })
    if (!dash?.students) dash = await pdp(token, 'GET', `education/v1/time-table/dashboard?groupId=${pdpGroupId}`)
    lessons = lessonsOf(dash)
    current = lessons.find((l) => l.status === 'STARTED')
    if (!current?.id) throw new PdpError('PDP: dars boshlandi, lekin topilmadi')
  }

  const byPdpId = new Map((dash.students ?? []).map((s) => [s.id, s]))
  const unmapped = []
  let marked = 0
  let absentCount = 0
  let reasonFieldId = null

  for (const row of attendance) {
    const student = row.pdpStudentId && byPdpId.get(row.pdpStudentId)
    const cell = student?.attendances?.find((a) => a.lessonId === current.id)
    if (!cell) {
      unmapped.push(row.name)
      continue
    }
    const wantPresent = row.status !== 'absent'
    let status = cell.status
    const isPresent = (s) => s === 'PARTICIPATED' || s === 'DEBTOR_PARTICIPATED'
    // PUT toggles; two tries at most so a surprise state can't loop.
    for (let i = 0; i < 2 && isPresent(status) !== wantPresent; i++) {
      const res = await pdp(token, 'PUT', `education/v1/student-attendance/${cell.id}`)
      status = res?.status ?? (wantPresent ? 'PARTICIPATED' : 'ABSENT')
    }
    if (isPresent(status) !== wantPresent) throw new PdpError(`PDP: ${row.name} davomati o'zgarmadi (${status})`)
    marked += 1

    if (!wantPresent) {
      absentCount += 1
      if (!reasonFieldId) {
        const fields = await pdp(token, 'GET', `education/v1/student-attendance/custom-fields/${cell.id}?groupId=${pdpGroupId}`)
        reasonFieldId = (fields ?? []).find((f) => /sabab/i.test(f.name))?.id ?? null
      }
      if (reasonFieldId) {
        await pdp(token, 'POST', `education/v1/student-attendance/add-custom-field-value-list/${cell.id}?groupId=${pdpGroupId}`, [
          { value: row.reason || ABSENT_REASON, customFieldId: reasonFieldId, needless: false, ownerId: cell.id },
        ])
      }
    }
  }

  await pdp(token, 'PATCH', `education/v1/lesson/finish?lessonId=${current.id}`)

  const parts = [`PDP: ${current.name} — ${marked} o'quvchi belgilandi`]
  if (absentCount) parts.push(`${absentCount} ta kelmagan, sababi bilan`)
  if (unmapped.length) parts.push(`PDP'da topilmadi: ${unmapped.join(', ')}`)
  return { status: 'done', message: parts.join(', '), pdpLessonId: current.id }
}

/** One-off linking of edu-erp groups/students to their PDP ids (run from the CLI). */
export const link = internalMutation({
  args: {
    groups: v.array(v.object({ groupId: v.id('groups'), pdpGroupId: v.string() })),
    students: v.array(v.object({ studentId: v.id('students'), pdpStudentId: v.string() })),
  },
  handler: async (ctx, { groups, students }) => {
    for (const g of groups) await ctx.db.patch(g.groupId, { pdpGroupId: g.pdpGroupId })
    for (const s of students) await ctx.db.patch(s.studentId, { pdpStudentId: s.pdpStudentId })
    return { groups: groups.length, students: students.length }
  },
})

/** PDP groups whose lessons are started automatically at their scheduled time (PDP fines a
 * lesson that isn't started). Names as in PDP, without the " (B)" branch suffix. */
const AUTO_START_GROUPS = ['P-1', 'F-6', 'F-12', 'F-15', 'F-16']
const TASHKENT_MS = 5 * 3600_000
const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
const minuteOfDay = (ms) => Math.floor((((ms + TASHKENT_MS) % 86_400_000) + 86_400_000) % 86_400_000 / 60_000)

export const autoStartHandled = internalQuery({
  args: { day: v.string() },
  handler: async (ctx, { day }) => {
    const rows = await ctx.db.query('pdpAutoStarts').order('desc').take(50)
    return rows.filter((r) => r.day === day).map((r) => r.pdpGroupId)
  },
})

export const autoStartRecord = internalMutation({
  args: { pdpGroupId: v.string(), day: v.string(), message: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.insert('pdpAutoStarts', { ...args, at: Date.now() })
  },
})

/** Minutes after the scheduled end before an auto-started lesson the teacher didn't finish is
 * closed with everyone marked present. */
const AUTO_CLOSE_AFTER_MIN = 20
const isPresent = (s) => s === 'PARTICIPATED' || s === 'DEBTOR_PARTICIPATED'

/** Every minute (pg_cron), for the AUTO_START_GROUPS on their PDP weekdays (schedule read live):
 * - from the start time: start the next lesson (no attendance), unless one is started/done today;
 * - 20 min after the end time: if today's lesson is still open (the teacher didn't close it,
 *   e.g. via edu-erp's `syncLesson`), mark every student present and finish it.
 * Each step runs once per group per day (`pdpAutoStarts`, key `<groupId>` / `<groupId>:close`). */
export const autoStartLessons = internalAction({
  args: {},
  handler: async (ctx) => {
    const token = process.env.PDP_TOKEN
    if (!token || tokenExpiry(token) < Date.now()) return 'no valid PDP_TOKEN'
    const now = Date.now()
    const local = new Date(now + TASHKENT_MS)
    const day = local.toISOString().slice(0, 10)
    const weekday = WEEKDAYS[local.getUTCDay()]
    const nowMin = minuteOfDay(now)

    const handled = new Set(await ctx.runQuery(internal.pdpSync.autoStartHandled, { day }))
    const groups = (await pdp(token, 'POST', 'education/v1/group/mentor', {})).filter(
      (g) =>
        g.status === 'STARTED' &&
        AUTO_START_GROUPS.includes(g.name.replace(/\s*\(.*\)$/, '')) &&
        g.weekdays?.includes(weekday),
    )

    const out = []
    for (const g of groups) {
      const start = minuteOfDay(g.lessonStartTime)
      const end = minuteOfDay(g.lessonEndTime)
      let step = null
      if (nowMin >= end + AUTO_CLOSE_AFTER_MIN && !handled.has(`${g.id}:close`)) step = 'close'
      else if (nowMin >= start && nowMin < end && !handled.has(g.id)) step = 'start'
      if (!step) continue
      try {
        const dash = await pdp(token, 'GET', `education/v1/time-table/dashboard?groupId=${g.id}`)
        const message = step === 'start' ? await startLesson(token, dash, day) : await closeLesson(token, g.id, dash, day)
        await ctx.runMutation(internal.pdpSync.autoStartRecord, {
          pdpGroupId: step === 'start' ? g.id : `${g.id}:close`,
          day,
          message,
        })
        out.push(`${g.name}: ${message}`)
      } catch (e) {
        out.push(`${g.name}: xato ${e?.message ?? e}`) // retried next minute
      }
    }
    return out
  },
})

async function startLesson(token, dash, day) {
  const timeTableId = dash?.timeTable?.value
  const lessons = lessonsOf(dash)
  const started = lessons.find((l) => l.status === 'STARTED')
  const doneToday = lessons.find((l) => l.status === 'COMPLETED' && l.lessonDateStr === day)
  const next = lessons.find((l) => l.status === 'NOT_LEARNED')
  if (started) return `${started.name} allaqachon boshlangan`
  if (doneToday) return `${doneToday.name} bugun o'tilgan`
  if (!timeTableId || !next) return "jadval yoki o'tilmagan dars topilmadi"
  await pdp(token, 'POST', 'education/v1/lesson/play', {
    contentId: next.lessonContentId,
    date: Date.parse(`${day}T00:00:00Z`),
    timeTableId,
  })
  return `${next.name} boshlandi`
}

async function closeLesson(token, pdpGroupId, dash, day) {
  const current = lessonsOf(dash).find((l) => l.status === 'STARTED')
  if (!current) return "yopiladigan ochiq dars yo'q"
  if (current.lessonDateStr && current.lessonDateStr !== day) return `${current.name} boshqa kunniki (${current.lessonDateStr}), tegilmadi`
  let marked = 0
  for (const student of dash.students ?? []) {
    const cell = student.attendances?.find((a) => a.lessonId === current.id)
    if (!cell) continue
    let status = cell.status
    for (let i = 0; i < 2 && !isPresent(status); i++) {
      const res = await pdp(token, 'PUT', `education/v1/student-attendance/${cell.id}`)
      status = res?.status ?? 'PARTICIPATED'
    }
    if (isPresent(status)) marked += 1
  }
  await pdp(token, 'PATCH', `education/v1/lesson/finish?lessonId=${current.id}`)
  return `${current.name} avtomatik yopildi, ${marked} o'quvchi bor`
}
