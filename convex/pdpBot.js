/* global process */
import { internalAction } from './_generated/server'
import { internal } from './_generated/api'
import { v } from 'convex/values'
import {
  ABSENT_REASON,
  PdpError,
  TASHKENT_MS,
  WEEKDAYS,
  baseName,
  esc,
  gid,
  hhmm,
  isMine,
  isPresent,
  keyboard,
  lessonsOf,
  minuteOfDay,
  pdp,
  tg,
  tokenExpiry,
} from './lib/pdp.js'

/** Telegram bot for controlling PDP Junior (app.pdp.uz) by hand: today's lessons, start a
 * lesson, mark attendance student by student, finish, per-group auto-start on/off, pause.
 * Updates arrive at POST /telegram (backend/entry.js); only TELEGRAM_CHAT_ID is answered.
 * Screens are edited in place; callback data is `<action>:<group uuid prefix>[:<arg>]`. */

const DAY_UZ = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba']
const DAY_SHORT = { MONDAY: 'Du', TUESDAY: 'Se', WEDNESDAY: 'Ch', THURSDAY: 'Pa', FRIDAY: 'Ju', SATURDAY: 'Sh', SUNDAY: 'Ya' }
const MONTH_UZ = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
const LINE = '━━━━━━━━━━━━━━━'

const COMMANDS = [
  { command: 'start', description: '🎛 Bosh menyu' },
  { command: 'bugun', description: '📅 Bugungi darslar' },
  { command: 'guruhlar', description: '👥 Barcha guruhlar' },
  { command: 'sozlamalar', description: '⚙️ Avtomatika sozlamalari' },
  { command: 'token', description: '🔑 PDP token holati' },
]

function clock(now = Date.now()) {
  const local = new Date(now + TASHKENT_MS)
  return {
    day: local.toISOString().slice(0, 10),
    weekday: WEEKDAYS[local.getUTCDay()],
    label: `${DAY_UZ[local.getUTCDay()]}, ${local.getUTCDate()}-${MONTH_UZ[local.getUTCMonth()]}`,
    min: minuteOfDay(now),
  }
}

const shortName = (s) => `${(s.firstName ?? '').trim()} ${(s.lastName ?? '').trim().slice(0, 1)}.`.trim()
const timeOf = (g) => `${hhmm(minuteOfDay(g.lessonStartTime))}–${hhmm(minuteOfDay(g.lessonEndTime))}`
const daysOf = (g) =>
  (g.weekdays ?? [])
    .slice()
    .sort((a, b) => ((WEEKDAYS.indexOf(a) + 6) % 7) - ((WEEKDAYS.indexOf(b) + 6) % 7))
    .map((d) => DAY_SHORT[d])
    .join(', ')

function token() {
  const t = process.env.PDP_TOKEN
  if (!t || tokenExpiry(t) < Date.now()) throw new PdpError('PDP tokeni yaroqsiz — ~/.pdp-sync orqali qayta kiring')
  return t
}

async function groups(t) {
  const list = await pdp(t, 'POST', 'education/v1/group/mentor', {})
  return (list ?? [])
    .filter((g) => ['STARTED', 'CREATED'].includes(g.status) && isMine(t, g))
    .sort((a, b) => minuteOfDay(a.lessonStartTime) - minuteOfDay(b.lessonStartTime) || a.name.localeCompare(b.name))
}

async function findGroup(t, short) {
  const g = (await groups(t)).find((x) => gid(x.id) === short)
  if (!g) throw new PdpError('Guruh topilmadi')
  return g
}

const dashboard = (t, g) => pdp(t, 'GET', `education/v1/time-table/dashboard?groupId=${g.id}`)

/** Where today's lesson of a group stands. */
function lessonState(dash, day) {
  const lessons = lessonsOf(dash)
  const started = lessons.find((l) => l.status === 'STARTED')
  const doneToday = lessons.find((l) => l.status === 'COMPLETED' && l.lessonDateStr === day)
  const next = lessons.find((l) => l.status === 'NOT_LEARNED')
  const learned = lessons.filter((l) => l.status === 'COMPLETED').length
  const students = dash?.students ?? []
  const cells = started ? students.map((s) => s.attendances?.find((a) => a.lessonId === started.id)) : []
  const present = cells.filter((c) => c && isPresent(c.status)).length
  return { lessons, started, doneToday, next, learned, students, present }
}

function stateLine(st, g, nowMin) {
  if (st.started) return `🟢 <b>${esc(st.started.name)}</b> ochiq · ${st.present}/${st.students.length} bor`
  if (st.doneToday) return `✅ <b>${esc(st.doneToday.name)}</b> o'tildi`
  if (!st.next) return "⚪️ O'tilmagan dars qolmagan"
  if (nowMin >= minuteOfDay(g.lessonEndTime)) return `🔴 <b>${esc(st.next.name)}</b> ochilmadi`
  return `⏳ <b>${esc(st.next.name)}</b> kutilmoqda`
}

function stateIcon(st, g, nowMin) {
  if (st.started) return '🟢'
  if (st.doneToday) return '✅'
  if (!st.next) return '⚪️'
  return nowMin >= minuteOfDay(g.lessonEndTime) ? '🔴' : '⏳'
}

function tokenLine() {
  const t = process.env.PDP_TOKEN
  const left = t ? tokenExpiry(t) - Date.now() : -1
  if (left <= 0) return '🔑 Token: ⛔️ yaroqsiz'
  const days = Math.floor(left / 86_400_000)
  const hours = Math.floor((left % 86_400_000) / 3_600_000)
  return `🔑 Token: ${left < 86_400_000 ? '⚠️' : '✅'} ${days ? `${days} kun ` : ''}${hours} soat qoldi`
}

// ---------------------------------------------------------------- screens

async function mainScreen(ctx) {
  const t = token()
  const now = clock()
  const settings = await ctx.runQuery(internal.pdpSync.getSettings, {})
  const today = (await groups(t)).filter((g) => g.weekdays?.includes(now.weekday))
  const states = await Promise.all(today.map(async (g) => [g, lessonState(await dashboard(t, g), now.day)]))
  const lines = [
    '🎛 <b>PDP Junior — boshqaruv</b>',
    LINE,
    `📅 ${now.label} · 🕒 ${hhmm(now.min)}`,
    tokenLine(),
    `🤖 Avtomatika: ${settings.paused ? '⏸ <b>pauzada</b>' : `✅ yoqilgan (${settings.autoGroups.length} guruh)`}`,
    '',
    `<b>Bugungi darslar</b> (${today.length})`,
  ]
  if (!today.length) lines.push('Bugun dars yo‘q 🎉')
  for (const [g, st] of states) {
    const auto = settings.autoGroups.includes(baseName(g.name)) ? '🤖' : '✋'
    lines.push('', `${auto} <b>${esc(baseName(g.name))}</b> · ${timeOf(g)}`, `   ${stateLine(st, g, now.min)}`)
  }
  const buttons = []
  for (let i = 0; i < states.length; i += 3) {
    buttons.push(states.slice(i, i + 3).map(([g, st]) => [`${stateIcon(st, g, now.min)} ${baseName(g.name)}`, `g:${gid(g.id)}`]))
  }
  buttons.push([['👥 Barcha guruhlar', 'gl'], ['⚙️ Sozlamalar', 'st']])
  buttons.push([['🔑 Token', 'tk'], ['🔄 Yangilash', 'm']])
  return { text: lines.join('\n'), buttons }
}

async function groupsScreen() {
  const t = token()
  const now = clock()
  const list = await groups(t)
  const lines = ['👥 <b>Barcha guruhlar</b>', LINE]
  for (const g of list) {
    const today = g.weekdays?.includes(now.weekday) ? ' · 📍bugun' : ''
    lines.push(`<b>${esc(baseName(g.name))}</b> — ${daysOf(g)} · ${timeOf(g)}${today}`)
  }
  const buttons = []
  for (let i = 0; i < list.length; i += 3) buttons.push(list.slice(i, i + 3).map((g) => [baseName(g.name), `g:${gid(g.id)}`]))
  buttons.push([['⬅️ Bosh menyu', 'm']])
  return { text: lines.join('\n'), buttons }
}

async function groupScreen(ctx, short, note) {
  const t = token()
  const now = clock()
  const g = await findGroup(t, short)
  const st = lessonState(await dashboard(t, g), now.day)
  const settings = await ctx.runQuery(internal.pdpSync.getSettings, {})
  const handled = new Set(await ctx.runQuery(internal.pdpSync.autoStartHandled, { day: now.day }))
  const auto = settings.autoGroups.includes(baseName(g.name))
  const skipped = handled.has(`${g.id}:skip`)
  const isToday = g.weekdays?.includes(now.weekday)
  const total = st.lessons.length
  const lines = [
    `👥 <b>${esc(g.name)}</b>`,
    LINE,
    `📆 ${daysOf(g)} · 🕒 ${timeOf(g)}${isToday ? ' · 📍 bugun' : ''}`,
    `🧑‍🎓 O'quvchilar: <b>${st.students.length}</b>`,
    `📊 O'tildi: <b>${st.learned}/${total}</b> dars`,
    `🤖 Avto: ${auto ? (skipped ? '⏭ bugun o‘chirilgan' : settings.paused ? '⏸ pauza' : '✅ yoqilgan') : '✋ qo‘lda'}`,
    '',
    isToday || st.started ? stateLine(st, g, now.min) : `📘 Keyingi: <b>${esc(st.next?.name ?? '—')}</b>`,
  ]
  if (note) lines.push('', note)
  const k = gid(g.id)
  const buttons = []
  if (st.started) buttons.push([['📝 Davomat', `a:${k}`], ['🏁 Yakunlash', `f:${k}`]])
  else if (st.next && !st.doneToday) buttons.push([[`▶️ Boshlash · ${st.next.name}`, `s:${k}`]])
  buttons.push([
    [auto ? '🤖 Avto: yoqilgan' : '✋ Avto: o‘chiq', `au:${k}`],
    ...(auto && isToday ? [[skipped ? '↩️ Bugun avto qaytarish' : '⏭ Bugun avtosiz', `sk:${k}`]] : []),
  ])
  buttons.push([['🔄 Yangilash', `g:${k}`], ['⬅️ Bosh menyu', 'm']])
  return { text: lines.join('\n'), buttons }
}

async function attendanceScreen(short, note) {
  const t = token()
  const g = await findGroup(t, short)
  const st = lessonState(await dashboard(t, g), clock().day)
  const k = gid(g.id)
  if (!st.started) return { text: `👥 <b>${esc(g.name)}</b>\n\nOchiq dars yo'q.`, buttons: [[['⬅️ Guruh', `g:${k}`]]] }
  const lines = [
    `📝 <b>Davomat — ${esc(baseName(g.name))}</b>`,
    LINE,
    `📘 ${esc(st.started.name)} · ✅ ${st.present} bor · ❌ ${st.students.length - st.present} yo'q`,
    '',
    "O'quvchini bosing — holati almashadi.",
  ]
  if (note) lines.push('', note)
  const cells = st.students.map((s, i) => {
    const cell = s.attendances?.find((a) => a.lessonId === st.started.id)
    return [`${cell && isPresent(cell.status) ? '✅' : '❌'} ${shortName(s)}`, `t:${k}:${i}`]
  })
  const buttons = []
  for (let i = 0; i < cells.length; i += 2) buttons.push(cells.slice(i, i + 2))
  buttons.push([['✅ Hammasi bor', `aa:${k}`], ['🏁 Yakunlash', `f:${k}`]])
  buttons.push([['🔄 Yangilash', `a:${k}`], ['⬅️ Guruh', `g:${k}`]])
  return { text: lines.join('\n'), buttons }
}

async function finishConfirm(short) {
  const t = token()
  const g = await findGroup(t, short)
  const st = lessonState(await dashboard(t, g), clock().day)
  const k = gid(g.id)
  if (!st.started) return { text: `👥 <b>${esc(g.name)}</b>\n\nOchiq dars yo'q.`, buttons: [[['⬅️ Guruh', `g:${k}`]]] }
  const absent = st.students.filter((s) => {
    const c = s.attendances?.find((a) => a.lessonId === st.started.id)
    return !c || !isPresent(c.status)
  })
  const lines = [
    `🏁 <b>Darsni yakunlaysizmi?</b>`,
    `📘 ${esc(st.started.name)}`,
    LINE,
    `👥 ${esc(g.name)}`,
    `✅ Bor: <b>${st.present}</b>   ❌ Yo'q: <b>${absent.length}</b>`,
  ]
  if (absent.length) lines.push('', `<b>Kelmaganlar</b> (sabab: «${ABSENT_REASON}»):`, ...absent.map((s) => `• ${esc(shortName(s))}`))
  return { text: lines.join('\n'), buttons: [[['✅ Ha, yakunlash', `fy:${k}`], ['📝 Davomat', `a:${k}`]], [['⬅️ Bekor qilish', `g:${k}`]]] }
}

async function settingsScreen(ctx) {
  const t = token()
  const settings = await ctx.runQuery(internal.pdpSync.getSettings, {})
  const list = await groups(t)
  const lines = [
    '⚙️ <b>Avtomatika sozlamalari</b>',
    LINE,
    `Holat: ${settings.paused ? '⏸ <b>pauzada</b> — hech narsa avtomatik qilinmaydi' : '✅ <b>ishlayapti</b>'}`,
    '',
    '🤖 belgilangan guruhlarda:',
    '• 5 daqiqa oldin tekshiruv xabari',
    '• vaqtida dars avtomatik ochiladi',
    '• tugagach 20 daqiqada yopilmasa — hamma «bor» bilan yopiladi',
    '',
    'Guruhni bosib yoqing / o‘chiring:',
  ]
  const cells = list.map((g) => {
    const on = settings.autoGroups.includes(baseName(g.name))
    return [`${on ? '🤖' : '▫️'} ${baseName(g.name)}`, `au:${gid(g.id)}:s`]
  })
  const buttons = []
  for (let i = 0; i < cells.length; i += 3) buttons.push(cells.slice(i, i + 3))
  buttons.push([[settings.paused ? '▶️ Avtomatikani yoqish' : '⏸ Pauza (hammasi)', 'pz']])
  buttons.push([['⬅️ Bosh menyu', 'm']])
  return { text: lines.join('\n'), buttons }
}

function tokenScreen() {
  const t = process.env.PDP_TOKEN
  const exp = t ? tokenExpiry(t) : 0
  const d = new Date(exp + TASHKENT_MS)
  const lines = ['🔑 <b>PDP token</b>', LINE, tokenLine()]
  if (exp) lines.push(`⏱ Tugaydi: ${d.getUTCDate()}-${MONTH_UZ[d.getUTCMonth()]}, ${hhmm(d.getUTCHours() * 60 + d.getUTCMinutes())}`)
  lines.push('', 'Token kompyuterdagi <code>~/.pdp-sync</code> skripti orqali avtomatik yangilanadi. Yaroqsiz bo‘lsa — PDP’ga qayta kiring.')
  return { text: lines.join('\n'), buttons: [[['🔄 Yangilash', 'tk'], ['⬅️ Bosh menyu', 'm']]] }
}

// ---------------------------------------------------------------- actions

async function startNow(ctx, short) {
  const t = token()
  const now = clock()
  const g = await findGroup(t, short)
  const dash = await dashboard(t, g)
  const st = lessonState(dash, now.day)
  if (st.started) return `ℹ️ ${st.started.name} allaqachon ochiq`
  if (st.doneToday) return `ℹ️ ${st.doneToday.name} bugun o'tilgan`
  if (!st.next || !dash?.timeTable?.value) return "⚠️ O'tilmagan dars yoki jadval topilmadi"
  await pdp(t, 'POST', 'education/v1/lesson/play', {
    contentId: st.next.lessonContentId,
    date: Date.parse(`${now.day}T00:00:00Z`),
    timeTableId: dash.timeTable.value,
  })
  await ctx.runMutation(internal.pdpSync.autoStartRecord, { pdpGroupId: g.id, day: now.day, message: `bot: ${st.next.name} boshlandi` })
  return `🟢 ${st.next.name} PDP Junior'da ochildi`
}

async function toggleStudent(short, index) {
  const t = token()
  const g = await findGroup(t, short)
  const st = lessonState(await dashboard(t, g), clock().day)
  const s = st.students[index]
  const cell = st.started && s?.attendances?.find((a) => a.lessonId === st.started.id)
  if (!cell) return '⚠️ O‘quvchi topilmadi'
  const res = await pdp(t, 'PUT', `education/v1/student-attendance/${cell.id}`)
  return `${isPresent(res?.status) ? '✅' : '❌'} ${shortName(s)}`
}

async function allPresent(short) {
  const t = token()
  const g = await findGroup(t, short)
  const st = lessonState(await dashboard(t, g), clock().day)
  if (!st.started) return "Ochiq dars yo'q"
  let n = 0
  for (const s of st.students) {
    const cell = s.attendances?.find((a) => a.lessonId === st.started.id)
    if (!cell || isPresent(cell.status)) continue
    let status = cell.status
    for (let i = 0; i < 2 && !isPresent(status); i++) status = (await pdp(t, 'PUT', `education/v1/student-attendance/${cell.id}`))?.status
    if (isPresent(status)) n += 1
  }
  return n ? `✅ ${n} o'quvchi «bor» qilindi` : '✅ Hamma allaqachon bor'
}

async function finishNow(ctx, short) {
  const t = token()
  const now = clock()
  const g = await findGroup(t, short)
  const st = lessonState(await dashboard(t, g), now.day)
  if (!st.started) return "Ochiq dars yo'q"
  let reasonFieldId
  let absent = 0
  for (const s of st.students) {
    const cell = s.attendances?.find((a) => a.lessonId === st.started.id)
    if (!cell || isPresent(cell.status)) continue
    absent += 1
    if (cell.hasCustomField) continue
    if (reasonFieldId === undefined) {
      const fields = await pdp(t, 'GET', `education/v1/student-attendance/custom-fields/${cell.id}?groupId=${g.id}`)
      reasonFieldId = (fields ?? []).find((f) => /sabab/i.test(f.name))?.id ?? null
    }
    if (reasonFieldId) {
      await pdp(t, 'POST', `education/v1/student-attendance/add-custom-field-value-list/${cell.id}?groupId=${g.id}`, [
        { value: ABSENT_REASON, customFieldId: reasonFieldId, needless: false, ownerId: cell.id },
      ])
    }
  }
  await pdp(t, 'PATCH', `education/v1/lesson/finish?lessonId=${st.started.id}`)
  for (const step of ['end', 'close']) {
    await ctx.runMutation(internal.pdpSync.autoStartRecord, { pdpGroupId: `${g.id}:${step}`, day: now.day, message: 'bot: yakunlandi' })
  }
  return `🏁 ${st.started.name} yakunlandi · ✅ ${st.present} · ❌ ${absent}`
}

async function toggleAuto(ctx, short) {
  const g = await findGroup(token(), short)
  const name = baseName(g.name)
  const { autoGroups } = await ctx.runQuery(internal.pdpSync.getSettings, {})
  const on = !autoGroups.includes(name)
  await ctx.runMutation(internal.pdpSync.setSettings, { patch: { autoGroups: on ? [...autoGroups, name] : autoGroups.filter((n) => n !== name) } })
  return on ? `🤖 ${name}: avto yoqildi` : `✋ ${name}: avto o'chirildi`
}

/** Skip (or un-skip) today's automatic steps for one group. */
async function toggleSkip(ctx, short) {
  const g = await findGroup(token(), short)
  const { day } = clock()
  const handled = new Set(await ctx.runQuery(internal.pdpSync.autoStartHandled, { day }))
  if (handled.has(`${g.id}:skip`)) {
    await ctx.runMutation(internal.pdpSync.autoStartUnrecord, { day, keys: [g.id, `${g.id}:warn`, `${g.id}:end`, `${g.id}:close`, `${g.id}:skip`], only: 'bot: skip' })
    return '↩️ Bugun avto qaytarildi'
  }
  for (const key of [`${g.id}:skip`, g.id, `${g.id}:warn`, `${g.id}:end`, `${g.id}:close`]) {
    if (!handled.has(key)) await ctx.runMutation(internal.pdpSync.autoStartRecord, { pdpGroupId: key, day, message: 'bot: skip' })
  }
  return `⏭ ${baseName(g.name)}: bugun avtomatik hech narsa qilinmaydi`
}

// ---------------------------------------------------------------- dispatch

async function route(ctx, data) {
  const [action, short, arg] = data.split(':')
  switch (action) {
    case 'm':
      return { screen: await mainScreen(ctx) }
    case 'gl':
      return { screen: await groupsScreen() }
    case 'st':
      return { screen: await settingsScreen(ctx) }
    case 'tk':
      return { screen: tokenScreen() }
    case 'pz': {
      const { paused } = await ctx.runQuery(internal.pdpSync.getSettings, {})
      await ctx.runMutation(internal.pdpSync.setSettings, { patch: { paused: !paused } })
      return { toast: paused ? '▶️ Avtomatika yoqildi' : '⏸ Avtomatika pauzada', screen: await settingsScreen(ctx) }
    }
    case 'g':
      return { screen: await groupScreen(ctx, short) }
    case 's': {
      const toast = await startNow(ctx, short)
      return { toast, screen: await groupScreen(ctx, short, toast) }
    }
    case 'a':
      return { screen: await attendanceScreen(short) }
    case 't': {
      const toast = await toggleStudent(short, Number(arg))
      return { toast, screen: await attendanceScreen(short) }
    }
    case 'aa': {
      const toast = await allPresent(short)
      return { toast, screen: await attendanceScreen(short, toast) }
    }
    case 'f':
      return { screen: await finishConfirm(short) }
    case 'fy': {
      const toast = await finishNow(ctx, short)
      return { toast, screen: await groupScreen(ctx, short, toast) }
    }
    case 'au': {
      const toast = await toggleAuto(ctx, short)
      return { toast, screen: arg === 's' ? await settingsScreen(ctx) : await groupScreen(ctx, short) }
    }
    case 'sk': {
      const toast = await toggleSkip(ctx, short)
      return { toast, screen: await groupScreen(ctx, short) }
    }
    default:
      return { toast: 'Noma’lum buyruq' }
  }
}

const COMMAND_ROUTES = { '/start': 'm', '/menu': 'm', '/bugun': 'm', '/guruhlar': 'gl', '/sozlamalar': 'st', '/token': 'tk' }

const errorScreen = (e) => ({
  text: `❌ <b>Xato</b>\n${LINE}\n<code>${esc(e?.message ?? e)}</code>`,
  buttons: [[['🔄 Qayta urinish', 'm']]],
})

export const handleUpdate = internalAction({
  args: { update: v.any() },
  handler: async (ctx, { update }) => {
    const allowed = String(process.env.TELEGRAM_CHAT_ID ?? '')
    const cb = update.callback_query
    const msg = update.message
    const chatId = String(cb?.message?.chat?.id ?? msg?.chat?.id ?? '')
    if (!chatId) return
    if (chatId !== allowed) {
      if (cb) await tg('answerCallbackQuery', { callback_query_id: cb.id, text: '⛔️ Ruxsat yo‘q' })
      else await tg('sendMessage', { chat_id: chatId, text: '⛔️ Bu bot shaxsiy. Ruxsat yo‘q.' })
      return
    }

    if (cb) {
      let result
      try {
        result = await route(ctx, cb.data ?? 'm')
      } catch (e) {
        result = { toast: '❌ Xato', screen: errorScreen(e) }
      }
      await tg('answerCallbackQuery', { callback_query_id: cb.id, text: result.toast ?? '' })
      if (result.screen) {
        await tg('editMessageText', {
          chat_id: chatId,
          message_id: cb.message.message_id,
          text: result.screen.text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
          reply_markup: keyboard(result.screen.buttons),
        })
      }
      return
    }

    const cmd = (msg?.text ?? '').trim().split(/[\s@]/)[0].toLowerCase()
    if (cmd === '/start') await tg('setMyCommands', { commands: COMMANDS })
    let screen
    try {
      screen = (await route(ctx, COMMAND_ROUTES[cmd] ?? 'm')).screen
    } catch (e) {
      screen = errorScreen(e)
    }
    await tg('sendMessage', {
      chat_id: chatId,
      text: screen.text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      reply_markup: keyboard(screen.buttons),
    })
  },
})
