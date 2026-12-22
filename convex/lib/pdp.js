/* global process */
/** PDP (adminapi.pdp.uz) + Telegram helpers shared by pdpSync (auto-start, mirror) and pdpBot. */

export const API = 'https://adminapi.pdp.uz/api/'
/** Written when the teacher left the reason empty. */
export const ABSENT_REASON = 'sababsiz'

export class PdpError extends Error {}

export function tokenExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return payload.exp * 1000
  } catch {
    return 0
  }
}

/** Whether the token's user is the group's own mentor (the JWT `sub` embeds the user id). */
export function isMine(token, group) {
  try {
    const sub = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub ?? ''
    return Boolean(group.mentorId) && sub.includes(group.mentorId)
  } catch {
    return false
  }
}

export async function pdp(token, method, path, body) {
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

export const lessonsOf = (dashboard) =>
  (dashboard?.lessons?.options ?? []).map((l) => ({ ...l, name: String(l.name ?? '').trim() })).sort((a, b) => a.orderIndex - b.orderIndex)

export const TASHKENT_MS = 5 * 3600_000
export const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
export const minuteOfDay = (ms) => Math.floor((((ms + TASHKENT_MS) % 86_400_000) + 86_400_000) % 86_400_000 / 60_000)
export const isPresent = (s) => s === 'PARTICIPATED' || s === 'DEBTOR_PARTICIPATED'

export const hhmm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Telegram Bot API call (TELEGRAM_BOT_TOKEN env). Returns `result`, or null when unset/failed. */
export async function tg(method, body) {
  const bot = process.env.TELEGRAM_BOT_TOKEN
  if (!bot) return null
  try {
    const res = await fetch(`https://api.telegram.org/bot${bot}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = await res.json()
    if (!json.ok) console.error('telegram', method, json.description)
    return json.ok ? json.result : null
  } catch (e) {
    console.error('telegram', method, e)
    return null
  }
}

/** Telegram call as the given bot. Unlike `tg` it returns Telegram's whole answer (`ok`,
 * `result`, `error_code`, `parameters`), so the caller can tell why it failed. A `FormData`
 * body is sent as is (files), anything else as JSON. */
export async function tgAs(bot, method, body) {
  const form = body instanceof FormData
  const res = await fetch(`https://api.telegram.org/bot${bot}/${method}`, {
    method: 'POST',
    ...(form ? { body } : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  return await res.json()
}

/** Inline keyboard from rows of [text, callback_data]. */
export const keyboard = (rows) => ({
  inline_keyboard: rows.filter((r) => r?.length).map((r) => r.map(([text, data]) => ({ text, callback_data: data }))),
})

/** Notice to the mentor's chat (TELEGRAM_CHAT_ID). No-op when unset; never throws. */
export async function telegram(html, buttons) {
  const chat = process.env.TELEGRAM_CHAT_ID
  if (!chat) return null
  return tg('sendMessage', {
    chat_id: chat,
    text: html,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(buttons ? { reply_markup: keyboard(buttons) } : {}),
  })
}

/** Short callback id of a PDP group (uuid prefix; unique among a mentor's groups). */
export const gid = (id) => id.slice(0, 8)

/** Default PDP groups started automatically (names without the " (B)" branch suffix). */
export const DEFAULT_AUTO_GROUPS = ['P-1', 'P-3', 'F-6', 'F-12', 'F-15', 'F-16']
export const baseName = (name) => name.replace(/\s*\(.*\)$/, '')

/** "12-dars · 12/48" style position of a lesson in its timetable. */
export function lessonLabel(lessons, lesson) {
  if (!lesson) return '—'
  const n = lessons.findIndex((l) => l.id === lesson.id) + 1
  return `${esc(lesson.name)} <i>(${n}/${lessons.length})</i>`
}

export function card({ icon, title, group, time, rows = [], footer }) {
  const lines = [`${icon} <b>${title}</b>`, '', `👥 Guruh: <b>${esc(group)}</b>`, `🕒 Vaqt: ${time}`]
  for (const [k, val] of rows) lines.push(`${k}: ${val}`)
  if (footer) lines.push('', footer)
  return lines.join('\n')
}
