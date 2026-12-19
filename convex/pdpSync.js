/* global process */
import { internalAction, internalMutation, internalQuery, query } from './_generated/server'
import { internal } from './_generated/api'
import { v } from 'convex/values'
import { requireLessonOwner } from './lib/scoping'
import { getDayKey } from '../src/shared/lib/stats/monthlyGoal.js'
import {
  ABSENT_REASON,
  DEFAULT_AUTO_GROUPS,
  PdpError,
  TASHKENT_MS,
  WEEKDAYS,
  baseName,
  card,
  gid,
  esc,
  hhmm,
  isPresent,
  lessonLabel,
  lessonsOf,
  minuteOfDay,
  pdp,
  telegram,
  tokenExpiry,
} from './lib/pdp.js'

/** Mirrors a lesson saved in edu-erp to PDP (app.pdp.uz), the way a mentor does it by hand:
 * start the lesson, mark each student, write "sababsiz" in "Sabab" for absentees, finish.
 *
 * PDP login needs reCAPTCHA, so the server can't log in. A script on the teacher's computer
 * (~/.pdp-sync) logs in with headless Chrome and keeps `PDP_TOKEN` in the Convex env fresh
 * (access tokens live 7 days). */

const MAX_ATTEMPTS = 3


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

export const autoStartHandled = internalQuery({
  args: { day: v.string() },
  handler: async (ctx, { day }) => {
    const rows = await ctx.db.query('pdpAutoStarts').order('desc').take(200)
    return rows.filter((r) => r.day === day).map((r) => r.pdpGroupId)
  },
})

export const autoStartRecord = internalMutation({
  args: { pdpGroupId: v.string(), day: v.string(), message: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.insert('pdpAutoStarts', { ...args, at: Date.now() })
  },
})

/** Undo `autoStartRecord` rows of a day (only those written with message `only`). */
export const autoStartUnrecord = internalMutation({
  args: { day: v.string(), keys: v.array(v.string()), only: v.string() },
  handler: async (ctx, { day, keys, only }) => {
    for (const key of keys) {
      const rows = await ctx.db
        .query('pdpAutoStarts')
        .withIndex('by_group_day', (q) => q.eq('pdpGroupId', key).eq('day', day))
        .collect()
      for (const r of rows) if (r.message === only) await ctx.db.delete(r._id)
    }
  },
})

/** Bot settings, one `pdpAutoStarts` row keyed 'settings'/'settings' (JSON in `message`). */
export const getSettings = internalQuery({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db
      .query('pdpAutoStarts')
      .withIndex('by_group_day', (q) => q.eq('pdpGroupId', 'settings').eq('day', 'settings'))
      .first()
    let saved = {}
    try {
      saved = row ? JSON.parse(row.message) : {}
    } catch {
      /* default */
    }
    return { autoGroups: DEFAULT_AUTO_GROUPS, paused: false, ...saved }
  },
})

export const setSettings = internalMutation({
  args: { patch: v.any() },
  handler: async (ctx, { patch }) => {
    const row = await ctx.db
      .query('pdpAutoStarts')
      .withIndex('by_group_day', (q) => q.eq('pdpGroupId', 'settings').eq('day', 'settings'))
      .first()
    let saved = {}
    try {
      saved = row ? JSON.parse(row.message) : {}
    } catch {
      /* default */
    }
    const next = { autoGroups: DEFAULT_AUTO_GROUPS, paused: false, ...saved, ...patch }
    if (row) await ctx.db.patch(row._id, { message: JSON.stringify(next), at: Date.now() })
    else await ctx.db.insert('pdpAutoStarts', { pdpGroupId: 'settings', day: 'settings', message: JSON.stringify(next), at: Date.now() })
    return next
  },
})

/** Minutes after the scheduled end before an auto-started lesson the teacher didn't finish is
 * closed with everyone marked present. */
const AUTO_CLOSE_AFTER_MIN = 20
/** Minutes before the start when the Telegram "starting soon" check is sent. */
const WARN_BEFORE_MIN = 5

/** Every minute (pg_cron), for the AUTO_START_GROUPS on their PDP weekdays (schedule read live):
 * - 5 min before the start: Telegram check ("starting soon", plus any problem found);
 * - from the start time: start the next lesson (no attendance), unless one is started/done today;
 * - at the end time: Telegram reminder that it will be closed automatically;
 * - 20 min after the end time: if today's lesson is still open (the teacher didn't close it,
 *   e.g. via edu-erp's `syncLesson`), mark every student present and finish it.
 * Each step runs once per group per day (`pdpAutoStarts`, key `<groupId>` / `<groupId>:<step>`). */
export const autoStartLessons = internalAction({
  args: {},
  handler: async (ctx) => {
    const now = Date.now()
    const local = new Date(now + TASHKENT_MS)
    const day = local.toISOString().slice(0, 10)
    const weekday = WEEKDAYS[local.getUTCDay()]
    const nowMin = minuteOfDay(now)
    const handled = new Set(await ctx.runQuery(internal.pdpSync.autoStartHandled, { day }))
    const settings = await ctx.runQuery(internal.pdpSync.getSettings, {})
    if (settings.paused) return 'paused'
    const record = (key, message) => ctx.runMutation(internal.pdpSync.autoStartRecord, { pdpGroupId: key, day, message })

    const token = process.env.PDP_TOKEN
    const expiry = token ? tokenExpiry(token) : 0
    if (expiry < now) {
      if (!handled.has('token')) {
        await telegram(
          `⛔️ <b>PDP tokeni yaroqsiz</b>\n\nAvtomatik dars boshlash <b>to'xtadi</b>.\nPDP'ga qayta kiring (~/.pdp-sync) — aks holda darslar ochilmaydi.`,
        )
        await record('token', 'no valid PDP_TOKEN')
      }
      return 'no valid PDP_TOKEN'
    }

    const groups = (await pdp(token, 'POST', 'education/v1/group/mentor', {})).filter(
      (g) =>
        ['STARTED', 'CREATED'].includes(g.status) &&
        (settings.autoGroups.includes(baseName(g.name)) || DEFAULT_AUTO_GROUPS.includes(baseName(g.name))) &&
        g.weekdays?.includes(weekday),
    )

    const out = []
    for (const g of groups) {
      // Own group switched to manual (✋): never start it, but warn on Telegram once if the
      // lesson is not open by start time, so a turned-off toggle can't silently cost a fine.
      if (!settings.autoGroups.includes(baseName(g.name))) {
        const start = minuteOfDay(g.lessonStartTime)
        const end = minuteOfDay(g.lessonEndTime)
        const key = `${g.id}:manual`
        if (nowMin < start || nowMin >= end || handled.has(key)) continue
        try {
          const dash = await pdp(token, 'GET', `education/v1/time-table/dashboard?groupId=${g.id}`)
          const lessons = lessonsOf(dash)
          const open = lessons.find((l) => l.status === 'STARTED' || (l.status === 'COMPLETED' && l.lessonDateStr === day))
          if (!open) {
            await telegram(
              card({
                icon: '🚨',
                title: 'Dars ochilmagan!',
                group: g.name,
                time: `${hhmm(start)} – ${hhmm(end)}`,
                rows: [['🤖 Avtomatika', "✋ o'chirilgan (qo'lda rejim)"]],
                footer: "Bu guruh uchun avtomatik ochish o'chiq. Hozir oching, aks holda jarima tushadi.",
              }),
              [[['▶️ Boshqarish', `g:${gid(g.id)}`]]],
            )
          }
          await record(key, open ? 'manual: ochiq' : 'manual: ogohlantirildi')
          out.push(`${g.name}: manual ${open ? 'ok' : 'alert'}`)
        } catch (e) {
          out.push(`${g.name}: manual xato ${e?.message ?? e}`)
        }
        continue
      }
      const start = minuteOfDay(g.lessonStartTime)
      const end = minuteOfDay(g.lessonEndTime)
      const time = `${hhmm(start)} – ${hhmm(end)}`
      let step = null
      if (nowMin >= end + AUTO_CLOSE_AFTER_MIN && !handled.has(`${g.id}:close`)) step = 'close'
      else if (nowMin >= end && nowMin < end + AUTO_CLOSE_AFTER_MIN && !handled.has(`${g.id}:end`)) step = 'end'
      else if (nowMin >= start && nowMin < end && !handled.has(g.id)) step = 'start'
      else if (nowMin >= start - WARN_BEFORE_MIN && nowMin < start && !handled.has(`${g.id}:warn`)) step = 'warn'
      if (!step) continue
      try {
        const dash = await pdp(token, 'GET', `education/v1/time-table/dashboard?groupId=${g.id}`)
        const ctxInfo = { group: g.name, time, day, start, expiry, now }
        const { message, html } =
          step === 'warn'
            ? warnLesson(dash, ctxInfo)
            : step === 'start'
              ? await startLesson(token, dash, ctxInfo)
              : step === 'end'
                ? endReminder(dash, ctxInfo)
                : await closeLesson(token, dash, ctxInfo)
        await record(step === 'start' ? g.id : `${g.id}:${step}`, message)
        if (html) await telegram(html, [[['🎛 Boshqarish', `g:${gid(g.id)}`]]])
        out.push(`${g.name}: ${message}`)
      } catch (e) {
        // retried next minute; tell Telegram once per step
        const key = `${g.id}:${step}:error`
        if (!handled.has(key)) {
          await telegram(
            card({
              icon: '❌',
              title: 'PDP xatosi',
              group: g.name,
              time,
              rows: [['⚙️ Bosqich', { warn: 'tekshiruv', start: 'boshlash', end: 'eslatma', close: 'yopish' }[step]], ['📝 Xato', `<code>${esc(e?.message ?? e)}</code>`]],
              footer: 'Har daqiqada qayta urinib ko‘riladi. PDP’ni qo‘lda tekshiring.',
            }),
            [[['🎛 Boshqarish', `g:${gid(g.id)}`]]],
          )
          await record(key, String(e?.message ?? e))
        }
        out.push(`${g.name}: xato ${e?.message ?? e}`)
      }
    }
    return out
  },
})

/** What startLesson would do, as a Telegram heads-up with any problem spelled out. */
function warnLesson(dash, { group, time, day, start, expiry, now }) {
  const lessons = lessonsOf(dash)
  const started = lessons.find((l) => l.status === 'STARTED')
  const doneToday = lessons.find((l) => l.status === 'COMPLETED' && l.lessonDateStr === day)
  const next = lessons.find((l) => l.status === 'NOT_LEARNED')
  const students = (dash?.students ?? []).length
  const problems = []
  if (!dash?.timeTable?.value) problems.push('Guruhning joriy jadvali topilmadi — dars ochilmaydi')
  if (started) problems.push(`${lessonLabel(lessons, started)} hali ochiq${started.lessonDateStr && started.lessonDateStr !== day ? ` (${esc(started.lessonDateStr)} kungi)` : ''} — yangisi ochilmaydi`)
  if (doneToday) problems.push(`${lessonLabel(lessons, doneToday)} bugun allaqachon o'tilgan`)
  if (!next && !started && !doneToday) problems.push("Jadvalda o'tilmagan dars qolmagan")
  if (!students) problems.push("Guruhda o'quvchi topilmadi")
  if (expiry - now < 24 * 3600_000) problems.push(`PDP tokeni ${Math.max(1, Math.round((expiry - now) / 3600_000))} soatda tugaydi — qayta kiring`)

  const rows = [
    ['📘 Dars', lessonLabel(lessons, started ?? next)],
    ['🧑‍🎓 O‘quvchilar', String(students)],
  ]
  const ok = !problems.length
  return {
    message: ok ? 'ogohlantirildi' : `ogohlantirildi, muammo: ${problems.length}`,
    html: card({
      icon: ok ? '⏰' : '⚠️',
      title: ok ? `${WARN_BEFORE_MIN} daqiqadan keyin dars boshlanadi` : `Dars ${hhmm(start)} da — muammo bor`,
      group,
      time,
      rows,
      footer: ok
        ? `✅ Hammasi joyida. ${hhmm(start)} da PDP Junior'da avtomatik ochiladi.`
        : `<b>Muammolar:</b>\n${problems.map((p) => `• ${p}`).join('\n')}`,
    }),
  }
}

async function startLesson(token, dash, { group, time, day }) {
  const timeTableId = dash?.timeTable?.value
  const lessons = lessonsOf(dash)
  const started = lessons.find((l) => l.status === 'STARTED')
  const doneToday = lessons.find((l) => l.status === 'COMPLETED' && l.lessonDateStr === day)
  const next = lessons.find((l) => l.status === 'NOT_LEARNED')
  const skip = (message, why) => ({
    message,
    html: card({ icon: 'ℹ️', title: 'Dars avtomatik ochilmadi', group, time, footer: why }),
  })
  if (started) return skip(`${started.name} allaqachon boshlangan`, `${lessonLabel(lessons, started)} allaqachon ochiq.`)
  if (doneToday) return skip(`${doneToday.name} bugun o'tilgan`, `${lessonLabel(lessons, doneToday)} bugun o'tilgan.`)
  if (!timeTableId || !next) return skip("jadval yoki o'tilmagan dars topilmadi", "⚠️ Jadval yoki o'tilmagan dars topilmadi — PDP'ni qo'lda tekshiring.")
  await pdp(token, 'POST', 'education/v1/lesson/play', {
    contentId: next.lessonContentId,
    date: Date.parse(`${day}T00:00:00Z`),
    timeTableId,
  })
  return {
    message: `${next.name} boshlandi`,
    html: card({
      icon: '🟢',
      title: "Dars boshlandi — PDP Junior'da ochildi",
      group,
      time,
      rows: [['📘 Dars', lessonLabel(lessons, next)]],
      footer: `Davomatni edu-erp'da saqlang. Yopilmasa, tugashidan ${AUTO_CLOSE_AFTER_MIN} daqiqa o'tib hamma «bor» qilib yopiladi.`,
    }),
  }
}

function endReminder(dash, { group, time }) {
  const lessons = lessonsOf(dash)
  const current = lessons.find((l) => l.status === 'STARTED')
  if (!current) return { message: 'tugadi, ochiq dars yo‘q', html: null }
  return {
    message: `${current.name} vaqti tugadi`,
    html: card({
      icon: '🔔',
      title: 'Dars vaqti tugadi',
      group,
      time,
      rows: [['📘 Dars', lessonLabel(lessons, current)]],
      footer: `Dars hali ochiq. ${AUTO_CLOSE_AFTER_MIN} daqiqada yopmasangiz, hamma «bor» qilib avtomatik yopiladi.`,
    }),
  }
}

async function closeLesson(token, dash, { group, time, day }) {
  const lessons = lessonsOf(dash)
  const current = lessons.find((l) => l.status === 'STARTED')
  if (!current) {
    const doneToday = lessons.find((l) => l.status === 'COMPLETED' && l.lessonDateStr === day)
    return {
      message: "yopiladigan ochiq dars yo'q",
      html: doneToday
        ? card({ icon: '🏁', title: 'Dars tugadi', group, time, rows: [['📘 Dars', lessonLabel(lessons, doneToday)]], footer: '✅ Davomat bilan yopilgan.' })
        : null,
    }
  }
  if (current.lessonDateStr && current.lessonDateStr !== day) {
    return {
      message: `${current.name} boshqa kunniki (${current.lessonDateStr}), tegilmadi`,
      html: card({ icon: '⚠️', title: 'Ochiq dars boshqa kunniki', group, time, rows: [['📘 Dars', lessonLabel(lessons, current)]], footer: `${esc(current.lessonDateStr)} kungi dars ochiq qolgan — qo'lda tekshiring.` }),
    }
  }
  let marked = 0
  const total = (dash.students ?? []).length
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
  return {
    message: `${current.name} avtomatik yopildi, ${marked} o'quvchi bor`,
    html: card({
      icon: '🏁',
      title: 'Dars tugadi — avtomatik yopildi',
      group,
      time,
      rows: [['📘 Dars', lessonLabel(lessons, current)], ['🧑‍🎓 Bor', `${marked}/${total}`]],
      footer: 'Davomat saqlanmagani uchun hamma «bor» qilib yopildi.',
    }),
  }
}
