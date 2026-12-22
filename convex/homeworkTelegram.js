/* global process */
import { internalAction, internalMutation, internalQuery } from './_generated/server'
import { internal } from './_generated/api'
import { v } from 'convex/values'
import { SITE, SITE_LINK, homeworkPdf, whenLabel } from './lib/homeworkPdf.js'
import { esc, keyboard, telegram, tgAs } from './lib/pdp.js'
import { lessonStartOn, nextLessonStart } from '../src/shared/lib/schedule/index.js'

/** New homework goes out as a PDF (`homework.insertHomework` queues `send`): to one Telegram
 * chat, where it stays pinned until it is due, and to the private chats of students who picked the group in the
 * bot (`handleUpdate`). A lesson left without homework gets an hourly reminder in the chat
 * (`remind`). All of it uses its own bot and chat (HOMEWORK_BOT_TOKEN, HOMEWORK_CHAT_ID),
 * apart from the PDP bot; failures are reported to the mentor through the PDP bot. */

/** Under the PDF in the chat: opens the homework page on the site. */
const LINK_BUTTON = { inline_keyboard: [[{ text: '🚀 Vazifani saytda topshirish', url: SITE_LINK }]] }

/** The chat belongs to the mentor whose groups are linked to PDP: other teachers' groups are
 * never mentioned in it. */
async function isMentorGroup(ctx, group) {
  const groups = await ctx.db
    .query('groups')
    .withIndex('by_teacher', (q) => q.eq('teacherId', group.teacherId))
    .collect()
  return groups.some((g) => g.pdpGroupId)
}

/** Sends to the homework chat with its bot; `call(bot, chatId)` makes the request. Returns the sent
 * message. Throws an
 * error that is safe to show (a failed fetch carries the URL, and the URL the bot token). */
async function toHomeworkChat(call) {
  const bot = process.env.HOMEWORK_BOT_TOKEN
  const chat = process.env.HOMEWORK_CHAT_ID
  if (!bot || !chat) throw new Error('HOMEWORK_BOT_TOKEN yoki HOMEWORK_CHAT_ID serverda yo‘q')
  try {
    let res = await call(bot, chat)
    // Telegram gives a chat a new id when it becomes a supergroup.
    const movedTo = res.parameters?.migrate_to_chat_id
    if (!res.ok && movedTo) res = await call(bot, String(movedTo))
    if (!res.ok) throw new Error(res.description)
    return res.result
  } catch (e) {
    // No `cause`: the original error may hold the bot token.
    // eslint-disable-next-line preserve-caught-error
    throw new Error(String(e?.message ?? e).replace(/bot\d+:[\w-]+/g, 'bot…'))
  }
}

async function reportFailure(groupName, problem, e) {
  const reason = String(e?.message ?? e)
  console.error('homework telegram', reason)
  await telegram(`❌ <b>${esc(groupName)}</b>: ${problem}.\n<code>${esc(reason)}</code>`)
}

/** What the sheet shows. Students may read it: no `criteria`, no `solution`. */
export const sheet = internalQuery({
  args: { homeworkId: v.id('homeworks') },
  handler: async (ctx, { homeworkId }) => {
    const h = await ctx.db.get(homeworkId)
    if (!h) return null // deleted right after it was given
    const group = await ctx.db.get(h.groupId)
    const lesson = await ctx.db.get(h.lessonId)
    if (!group || !lesson) return null
    if (!(await isMentorGroup(ctx, group))) return null
    return {
      groupId: group._id,
      groupName: group.name,
      lessonNumber: lesson.lessonNumber,
      title: h.title,
      task: h.task,
      exercises: (h.exercises ?? []).map((e) => ({ text: e.text })),
      maxCoins: h.maxCoins,
      createdAt: h.createdAt,
      dueAt: h.dueAt,
    }
  },
})

/** `file`: the PDF's bytes, or the file_id Telegram gave it (sent again without uploading). */
function documentForm(chatId, file, filename, caption) {
  const form = new FormData()
  form.append('chat_id', chatId)
  form.append('caption', caption)
  form.append('parse_mode', 'HTML')
  form.append('reply_markup', JSON.stringify(LINK_BUTTON))
  if (typeof file === 'string') form.append('document', file)
  else form.append('document', new Blob([file], { type: 'application/pdf' }), filename)
  return form
}

export const send = internalAction({
  args: { homeworkId: v.id('homeworks') },
  handler: async (ctx, { homeworkId }) => {
    const s = await ctx.runQuery(internal.homeworkTelegram.sheet, { homeworkId })
    if (!s) return
    const caption = [
      `📚 <b>${esc(s.groupName)}</b> guruhiga uyga vazifa berildi!`,
      `${s.lessonNumber}-dars · ${esc(s.title)}`,
      '',
      `🟢 Boshlanishi: <b>${whenLabel(s.createdAt)}</b>`,
      `🔴 Tugashi: <b>${whenLabel(s.dueAt)}</b>`,
    ].join('\n')
    const filename = `${s.groupName} ${s.lessonNumber}-dars uy vazifasi.pdf`.replace(/[\\/:*?"<>|]/g, '-')

    let file
    let message
    try {
      file = await homeworkPdf(s)
      message = await toHomeworkChat((bot, chat) => tgAs(bot, 'sendDocument', documentForm(chat, file, filename, caption)))
    } catch (e) {
      await reportFailure(s.groupName, 'uy vazifasi PDF’i guruh chatiga yuborilmadi', e)
    }
    if (message) {
      try {
        // Pinning notifies everyone; the bot must be an admin allowed to pin.
        await toHomeworkChat((bot) =>
          tgAs(bot, 'pinChatMessage', { chat_id: message.chat.id, message_id: message.message_id, disable_notification: false }),
        )
        await ctx.scheduler.runAt(s.dueAt, internal.homeworkTelegram.unpin, {
          chatId: String(message.chat.id),
          messageId: message.message_id,
          groupName: s.groupName,
        })
      } catch (e) {
        await reportFailure(s.groupName, 'uy vazifasi yuborildi, lekin qadalmadi (bot guruhda admin va xabar qadash huquqi bormi?)', e)
      }
    }
    const bot = process.env.HOMEWORK_BOT_TOKEN
    if (file && bot) await sendToSubscribers(ctx, bot, s, message?.document?.file_id ?? file, filename, caption)
  },
})

/** The deadline has passed: the homework is no longer pinned (the message itself stays). */
export const unpin = internalAction({
  args: { chatId: v.string(), messageId: v.number(), groupName: v.string() },
  handler: async (ctx, { chatId, messageId, groupName }) => {
    try {
      await toHomeworkChat((bot) => tgAs(bot, 'unpinChatMessage', { chat_id: chatId, message_id: messageId }))
    } catch (e) {
      // Someone already unpinned or deleted it.
      if (/not found/i.test(e.message)) return
      await reportFailure(groupName, 'muddati o‘tgan uy vazifasi guruhda qadalganicha qoldi', e)
    }
  },
})

/** The same sheet to each student who picked this group in the bot, one after another
 * (Telegram allows about 30 messages a second). */
async function sendToSubscribers(ctx, bot, s, file, filename, caption) {
  const gone = []
  let failed = 0
  for (const chatId of await ctx.runQuery(internal.homeworkTelegram.subscribers, { groupId: s.groupId })) {
    try {
      const post = () => tgAs(bot, 'sendDocument', documentForm(chatId, file, filename, caption))
      let res = await post()
      if (res.error_code === 429) {
        await new Promise((r) => setTimeout(r, Math.min(res.parameters?.retry_after ?? 1, 30) * 1000))
        res = await post()
      }
      if (res.ok) file = res.result.document?.file_id ?? file
      else if (res.error_code === 403) gone.push(chatId) // blocked the bot
      else failed += 1
    } catch {
      failed += 1
    }
  }
  if (gone.length) await ctx.runMutation(internal.homeworkTelegram.unsubscribe, { chatIds: gone })
  if (failed) await reportFailure(s.groupName, 'uy vazifasi ayrim o‘quvchilarning shaxsiy chatiga yuborilmadi', `${failed} ta chat`)
}

// ---------------------------------------------------------------- students' private chats
export const subscribers = internalQuery({
  args: { groupId: v.id('groups') },
  handler: async (ctx, { groupId }) =>
    (
      await ctx.db
        .query('homeworkSubscribers')
        .withIndex('by_group', (q) => q.eq('groupId', groupId))
        .collect()
    ).map((r) => r.chatId),
})

/** The mentor's groups to pick from, and the one this chat has picked. */
export const picker = internalQuery({
  args: { chatId: v.string() },
  handler: async (ctx, { chatId }) => {
    const all = await ctx.db.query('groups').collect()
    const mentors = new Set(all.filter((g) => g.pdpGroupId && g.teacherId).map((g) => g.teacherId))
    const row = await ctx.db
      .query('homeworkSubscribers')
      .withIndex('by_chat', (q) => q.eq('chatId', chatId))
      .first()
    return all
      .filter((g) => mentors.has(g.teacherId))
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
      .map((g) => ({ id: g._id, name: g.name, picked: g._id === row?.groupId }))
  },
})

export const subscribe = internalMutation({
  args: { chatId: v.string(), groupId: v.id('groups') },
  handler: async (ctx, { chatId, groupId }) => {
    const row = await ctx.db
      .query('homeworkSubscribers')
      .withIndex('by_chat', (q) => q.eq('chatId', chatId))
      .first()
    if (row) await ctx.db.patch(row._id, { groupId })
    else await ctx.db.insert('homeworkSubscribers', { chatId, groupId, createdAt: Date.now() })
  },
})

export const unsubscribe = internalMutation({
  args: { chatIds: v.array(v.string()) },
  handler: async (ctx, { chatIds }) => {
    for (const chatId of chatIds) {
      const rows = await ctx.db
        .query('homeworkSubscribers')
        .withIndex('by_chat', (q) => q.eq('chatId', chatId))
        .collect()
      for (const r of rows) await ctx.db.delete(r._id)
    }
  },
})

/** Updates of the homework bot (POST /telegram-homework). Only private chats are answered:
 * any message shows the group picker. */
export const handleUpdate = internalAction({
  args: { update: v.any() },
  handler: async (ctx, { update }) => {
    const bot = process.env.HOMEWORK_BOT_TOKEN
    const cb = update.callback_query
    const chat = (cb?.message ?? update.message)?.chat
    if (!bot || chat?.type !== 'private') return
    const chatId = String(chat.id)

    let groups = await ctx.runQuery(internal.homeworkTelegram.picker, { chatId })
    let toast = ''
    if (cb?.data === 'off') {
      await ctx.runMutation(internal.homeworkTelegram.unsubscribe, { chatIds: [chatId] })
      toast = 'Xabarlar to‘xtatildi'
    } else if (cb) {
      const group = groups.find((g) => `g:${g.id}` === cb.data)
      if (group) await ctx.runMutation(internal.homeworkTelegram.subscribe, { chatId, groupId: group.id })
      toast = group ? `${group.name} tanlandi` : 'Guruh topilmadi'
    }
    if (cb) groups = await ctx.runQuery(internal.homeworkTelegram.picker, { chatId })

    const picked = groups.find((g) => g.picked)
    const buttons = groups.map((g) => [`${g.picked ? '✅ ' : ''}${g.name}`, `g:${g.id}`])
    const rows = []
    for (let i = 0; i < buttons.length; i += 2) rows.push(buttons.slice(i, i + 2))
    if (picked) rows.push([['🔕 Xabarlarni to‘xtatish', 'off']])
    const screen = {
      chat_id: chatId,
      text: picked
        ? `✅ Guruhingiz: <b>${esc(picked.name)}</b>\n\nYangi uyga vazifa berilganda PDF shu yerga keladi. Guruhingiz boshqa bo‘lsa, pastdan tanlang.`
        : '👋 Assalomu alaykum!\n\nQaysi guruhda o‘qiysiz? Tanlang — yangi uyga vazifalar shu yerga keladi.',
      parse_mode: 'HTML',
      reply_markup: keyboard(rows),
    }
    if (cb) {
      await tgAs(bot, 'answerCallbackQuery', { callback_query_id: cb.id, text: toast })
      await tgAs(bot, 'editMessageText', { ...screen, message_id: cb.message.message_id })
    } else await tgAs(bot, 'sendMessage', screen)
  },
})

// ---------------------------------------------------------------- "no homework yet" reminders
const HOUR_MS = 3600000
const TASHKENT_MS = 5 * HOUR_MS
/** No reminders at night (Tashkent hours): they wait until the morning. */
const QUIET_FROM = 23
const QUIET_UNTIL = 8

function outsideQuietHours(ms) {
  const local = new Date(ms + TASHKENT_MS)
  const hour = local.getUTCHours()
  if (hour < QUIET_FROM && hour >= QUIET_UNTIL) return ms
  if (hour >= QUIET_FROM) local.setUTCDate(local.getUTCDate() + 1)
  return local.setUTCHours(QUIET_UNTIL, 0, 0, 0) - TASHKENT_MS
}

const lessonTime = (lesson) => new Date(lesson.date).getTime()
/** When the lesson ended by the group's timetable (without one: when it was saved). */
const lessonEnd = (group, lesson) =>
  group.endTime ? lessonStartOn({ startTime: group.endTime }, lessonTime(lesson)) : lessonTime(lesson)
/** Reminders stop when the next lesson begins: that one gets its own. */
const remindUntil = (group, lesson) => nextLessonStart(group, lessonTime(lesson)) ?? lessonEnd(group, lesson) + 48 * HOUR_MS

/** Called by `lessons.saveSession`: first reminder one hour after the lesson's end. A lesson
 * saved later than that still leaves the teacher a few minutes to give the homework. */
export async function queueHomeworkReminder(ctx, group, lesson) {
  if (!(await isMentorGroup(ctx, group))) return
  const at = outsideQuietHours(Math.max(lessonEnd(group, lesson) + HOUR_MS, Date.now() + 10 * 60000))
  if (at < remindUntil(group, lesson)) await ctx.scheduler.runAt(at, internal.homeworkTelegram.remind, { lessonId: lesson._id })
}

/** Null when nothing is owed any more (homework given, lesson deleted, next lesson begun);
 * otherwise queues the next hourly reminder and returns what this one says. */
export const nextReminder = internalMutation({
  args: { lessonId: v.id('lessons') },
  handler: async (ctx, { lessonId }) => {
    const lesson = await ctx.db.get(lessonId)
    const group = lesson && (await ctx.db.get(lesson.groupId))
    if (!group || Date.now() >= remindUntil(group, lesson)) return null
    const given = await ctx.db
      .query('homeworks')
      .withIndex('by_lesson', (q) => q.eq('lessonId', lessonId))
      .first()
    if (given) return null
    const at = outsideQuietHours(Date.now() + HOUR_MS)
    if (at < remindUntil(group, lesson)) await ctx.scheduler.runAt(at, internal.homeworkTelegram.remind, { lessonId })
    return { groupId: group._id, groupName: group.name, lessonNumber: lesson.lessonNumber, endedAt: lessonEnd(group, lesson) }
  },
})

export const remind = internalAction({
  args: { lessonId: v.id('lessons') },
  handler: async (ctx, { lessonId }) => {
    const r = await ctx.runMutation(internal.homeworkTelegram.nextReminder, { lessonId })
    if (!r) return
    const text = [
      `⚠️ ${esc(process.env.HOMEWORK_TAG ?? '')} <b>${esc(r.groupName)}</b> guruhiga uyga vazifa berilmagan!`,
      '',
      `📖 ${r.lessonNumber}-dars · tugagan: <b>${whenLabel(r.endedAt)}</b>`,
      'Iltimos, shu guruhga uyga vazifa qo‘shing.',
    ].join('\n')
    const button = { inline_keyboard: [[{ text: '➕ Uyga vazifa qo‘shish', url: `${SITE}/guruhlar/${r.groupId}` }]] }
    try {
      await toHomeworkChat((bot, chat) => tgAs(bot, 'sendMessage', { chat_id: chat, text, parse_mode: 'HTML', reply_markup: button }))
    } catch (e) {
      await reportFailure(r.groupName, 'uyga vazifa eslatmasi Telegramga yuborilmadi', e)
    }
  },
})
