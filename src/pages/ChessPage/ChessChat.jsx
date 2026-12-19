import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useMutation, useQuery } from 'convex/react'
import { api } from '@convex/_generated/api'
import { toast } from 'sonner'
import { History, MessageCircle, SendHorizontal, Smile, X } from 'lucide-react'
import { useAuthStore } from '@/entities/session/model/store'
import { cn } from '@/shared/lib/utils'
import { GOLD } from './chessUi'

const QUICK = ['👍', '😂', '🔥', '😮', '🤝', 'GG', 'Omad!', 'Zo‘r yurish!']

/** How long a new message stays over the board before it fades. */
const FADE_MS = 6000

const timeOf = (ms) => new Date(ms).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })

/**
 * Small chat for an online game: a 💬 button in the header (next to ☰) with an unread count,
 * a compact panel above the tab bar, and a short-lived bubble when the opponent writes while
 * the panel is closed. Only the two players ever see it.
 */
export function ChessChat({ slot, gameId, local }) {
  const token = useAuthStore((s) => s.token)
  const userId = String(useAuthStore((s) => s.userId))
  // `local` = { messages, send }: a chat kept on this device (the game against the computer).
  const remote = useQuery(api.chess.messages, !local && token && gameId ? { token, gameId } : 'skip')
  const messages = local ? local.messages : remote
  const send = useMutation(api.chess.send)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [emojis, setEmojis] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [openedAt, setOpenedAt] = useState(0)
  const [seen, setSeen] = useState(null)
  const [dismissed, setDismissed] = useState(null)
  const listRef = useRef(null)

  const list = messages ?? []
  const fromOthers = list.filter((m) => m.userId !== userId)
  const lastOther = fromOthers[fromOthers.length - 1]

  // What was already there when the game opened counts as read, and gets no bubble.
  if (messages && seen === null) {
    setSeen(fromOthers.length)
    setDismissed(lastOther?._id ?? '')
  }
  if (open && seen !== null && seen !== fromOthers.length) setSeen(fromOthers.length)
  // A message's few seconds over the board count from when you could first see it: when it
  // arrived, or when you opened the chat. The newest one never fades.
  const shownAt = (m) => Math.max(m.createdAt, openedAt)
  const unread = seen === null ? 0 : Math.max(0, fromOthers.length - seen)
  const bubble = !open && lastOther && dismissed !== null && lastOther._id !== dismissed ? lastOther : null

  useEffect(() => {
    if (!bubble) return
    const id = setTimeout(() => setDismissed(bubble._id), 4500)
    return () => clearTimeout(id)
  }, [bubble])

  // A slow clock while the chat is open, so floating messages fade on time.
  useEffect(() => {
    if (!open) return
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [open])

  useEffect(() => {
    const el = listRef.current
    if (open && el) el.scrollTop = el.scrollHeight
  }, [open, expanded, list.length])

  const submit = async (value) => {
    const body = (value ?? text).trim()
    if (!body) return
    if (value === undefined) setText('')
    try {
      if (local) local.send(body)
      else await send({ token, gameId, text: body })
    } catch (err) {
      toast.error(typeof err?.data === 'string' ? err.data : "Xabar yuborilmadi")
      if (value === undefined) setText(body)
    }
  }

  if (!slot) return null

  return createPortal(
    <>
      <button
        type="button"
        aria-label="Chat"
        onClick={() => {
          if (!open) {
            setOpenedAt(Date.now())
            setNow(Date.now())
          }
          setOpen((o) => !o)
        }}
        className={cn(
          'relative flex size-[38px] items-center justify-center rounded-[12px] border transition active:scale-95',
          open ? cn(GOLD, 'border-transparent') : 'border-white/[0.08] bg-[#1c2236]/90 text-white hover:bg-[#232a42]',
        )}
      >
        <MessageCircle className="size-[19px]" />
        {unread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-[18px] min-w-[18px] animate-bounce items-center justify-center rounded-full bg-[#ff453a] px-1 text-[11px] font-bold text-white ring-2 ring-[#11162a]">
            {unread}
          </span>
        )}
      </button>

      {bubble && (
        <button
          type="button"
          onClick={() => {
            setDismissed(bubble._id)
            setOpenedAt(Date.now())
            setNow(Date.now())
            setOpen(true)
          }}
          className="fixed top-[128px] left-1/2 z-50 flex max-w-[86vw] -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-[#232a42]/95 py-2 pr-4 pl-2 text-left shadow-[0_14px_30px_-10px_rgb(0_0_0/.9)] md:backdrop-blur-md"
        >
          <span className={cn(GOLD, 'flex size-7 shrink-0 items-center justify-center rounded-full')}>
            <MessageCircle className="size-4" />
          </span>
          <span className="min-w-0 truncate text-sm text-white">
            <b className="text-[#f5b82e]">@{bubble.name}</b> {bubble.text}
          </span>
        </button>
      )}

      {open && (
        // No backdrop and nothing over the board: the input bar takes the tab bar's place (no
        // need for tabs while chatting); new messages float up over the board half-transparent,
        // let taps through and fade after a few seconds. "Tarix" shows the whole conversation.
        <div className="pointer-events-none fixed inset-x-3 bottom-[max(6px,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-[536px] flex-col gap-2">
          <div
            ref={listRef}
            className={cn(
              'flex flex-col gap-1.5 overflow-y-auto px-1 [scrollbar-width:none]',
              expanded ? 'pointer-events-auto max-h-[50dvh] rounded-[20px] border border-white/[0.08] bg-[#11162a]/50 p-3 md:backdrop-blur-md' : 'max-h-[26dvh] overflow-hidden',
            )}
          >
            {(expanded ? list : list.filter((m, i) => i === list.length - 1 || now - shownAt(m) < FADE_MS).slice(-4)).map((m, i, arr) => {
              const mine = m.userId === userId
              const first = i === 0 || arr[i - 1].userId !== m.userId
              const emojiOnly = /^\p{Extended_Pictographic}{1,3}$/u.test(m.text)
              const fading = !expanded && m !== list[list.length - 1] && now - shownAt(m) > FADE_MS - 1200
              return (
                <div key={m._id} className={cn('flex flex-col transition-opacity duration-1000', mine ? 'items-end' : 'items-start', fading && 'opacity-0')}>
                  {first && !mine && <span className="mb-0.5 px-2 text-[11px] font-semibold text-[#f5b82e] [text-shadow:0_1px_3px_rgb(0_0_0/.9)]">@{m.name}</span>}
                  {emojiOnly ? (
                    <span className="text-[28px] leading-none drop-shadow-[0_2px_4px_rgb(0_0_0/.6)]">{m.text}</span>
                  ) : (
                    <div
                      className={cn(
                        'max-w-[78%] rounded-[16px] px-3 py-1.5 text-[14px] leading-snug break-words shadow-[0_6px_16px_-8px_rgb(0_0_0/.9)]',
                        mine ? 'rounded-br-[5px] bg-[#f5b82e] text-[#17130a]' : 'rounded-bl-[5px] bg-[#262d45] text-[#eef0f6]',
                      )}
                    >
                      {m.text}
                      <span className={cn('ml-2 align-bottom text-[10px]', mine ? 'text-[#17130a]/55' : 'text-[#aab2c8]/70')}>{timeOf(m.createdAt)}</span>
                    </div>
                  )}
                </div>
              )
            })}
            {expanded && list.length === 0 && <div className="py-4 text-center text-sm text-[#6f7894]">Hali xabar yo‘q. Raqibingizga salom yozing 👋</div>}
          </div>

          {emojis && (
            <div className="pointer-events-auto flex gap-1.5 overflow-x-auto rounded-[18px] border border-white/[0.08] bg-[#171c2e]/50 p-1.5 md:backdrop-blur-md [scrollbar-width:none]">
              <button
                type="button"
                onClick={() => setExpanded((x) => !x)}
                className={cn('flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[13px] font-semibold transition', expanded ? GOLD : 'bg-[#262d45] text-[#e6e9f2]')}
              >
                <History className="size-3.5" /> Tarix
              </button>
              {QUICK.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => submit(q)}
                  className="h-8 shrink-0 rounded-full bg-[#262d45] px-3 text-[13px] font-semibold text-[#e6e9f2] transition active:scale-95 hover:bg-white/[0.12]"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form
            className="pointer-events-auto flex gap-1.5 rounded-[18px] border border-white/[0.08] bg-[#171c2e]/50 p-1.5 shadow-[0_16px_36px_-14px_rgb(0_0_0/.9)] md:backdrop-blur-md"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <button
              type="button"
              aria-label="Tezkor javoblar"
              onClick={() => setEmojis((x) => !x)}
              className={cn('flex size-10 shrink-0 items-center justify-center rounded-[13px] transition', emojis ? GOLD : 'bg-[#262d45] text-[#c9cee0]')}
            >
              <Smile className="size-[19px]" />
            </button>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={200}
              placeholder="Xabar yozing…"
              className="h-10 min-w-0 flex-1 rounded-[13px] border border-white/[0.08] bg-[#0b0f1c] px-3 text-[16px] text-white placeholder:text-[#6f7894] focus:border-[#f5b82e]/60 focus:outline-none"
            />
            <button type="submit" aria-label="Yuborish" disabled={!text.trim()} className={cn(GOLD, 'flex size-10 shrink-0 items-center justify-center rounded-[13px] disabled:opacity-40')}>
              <SendHorizontal className="size-[18px]" />
            </button>
            <button type="button" aria-label="Chatni yopish" onClick={() => setOpen(false)} className="flex size-10 shrink-0 items-center justify-center rounded-[13px] bg-[#262d45] text-[#c9cee0]">
              <X className="size-[18px]" />
            </button>
          </form>
        </div>
      )}
    </>,
    slot,
  )
}
