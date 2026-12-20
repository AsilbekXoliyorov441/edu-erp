import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '@convex/_generated/api'
import { Chess } from 'chess.js'
import { toast } from 'sonner'
import { ArrowLeft, Check, Lock, Copy, Flag, Inbox, Link2, ListOrdered, Plus, Send, Share2, Swords, Timer, Trophy, X } from 'lucide-react'
import { useAuthStore } from '@/entities/session/model/store'
import { cn } from '@/shared/lib/utils'
import { Board2D, BoardArea } from './Board2D'
import { ActionMenu, Avatar, CARD, GOLD, Label, PlayerCard, ResultOverlay, Segmented, Sheet, XpBar } from './chessUi'
import { capturedPieces, materialDiff, xpInfo } from './chessLogic'
import { ChessChat } from './ChessChat'
import { SilentBoundary } from '@/shared/ui/silent-boundary'



/** Game id lives in the address (?game=…), so a refresh or a shared link lands back in it. */
function useGameParam() {
  const [id, setId] = useState(() => new URLSearchParams(window.location.search).get('game'))
  const set = (next) => {
    const url = new URL(window.location.href)
    if (next) url.searchParams.set('game', next)
    else url.searchParams.delete('game')
    window.history.replaceState(null, '', url)
    setId(next)
  }
  return [id, set]
}

const CONTROLS = [
  { id: '1+0', label: '1 daq', group: 'Bullet' },
  { id: '3+0', label: '3 daq', group: 'Blitz' },
  { id: '3+2', label: '3 | 2', group: 'Blitz' },
  { id: '5+0', label: '5 daq', group: 'Blitz' },
  { id: '10+0', label: '10 daq', group: 'Rapid' },
  { id: '15+10', label: '15 | 10', group: 'Rapid' },
]
const controlLabel = (g) => (g.baseMin ? `${g.baseMin}${g.incSec ? ` | ${g.incSec}` : ' daq'}` : 'Vaqtsiz')

const errText = (err, fallback) => (typeof err?.data === 'string' ? err.data : fallback)

const prettyCode = (c) => (c ? `${c.slice(0, 3)}-${c.slice(3)}` : '')
// The standalone chess app opens for everyone: members keep their account, others pick a username.
const gameLink = (id) => `${window.location.origin}/chess/?game=${id}`

/** Phone share sheet (Telegram, WhatsApp…) where there is one, else copy to the clipboard. */
async function shareText({ text, url }) {
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Shaxmat', text, url })
      return
    } catch (err) {
      if (err?.name === 'AbortError') return
    }
  }
  await navigator.clipboard?.writeText(url ? `${text} ${url}` : text)
  toast.success('Nusxalandi — do‘stingizga yuboring')
}

export function OnlineChess({ menuSlot }) {
  const [gameId, setGameId] = useGameParam()
  return gameId ? <OnlineGame key={gameId} gameId={gameId} menuSlot={menuSlot} onExit={() => setGameId(null)} onOpen={setGameId} /> : <Lobby onOpen={setGameId} />
}

function Lobby({ onOpen }) {
  const token = useAuthStore((s) => s.token)
  const userId = useAuthStore((s) => s.userId)
  const lobby = useQuery(api.chess.lobby, token ? { token } : 'skip')
  const create = useMutation(api.chess.create)
  const join = useMutation(api.chess.join)
  const [color, setColor] = useState('random')
  const [control, setControl] = useState('5+0')
  const [busy, setBusy] = useState(false)
  const [friendCode, setFriendCode] = useState('')
  const profile = useQuery(api.chess.myProfile, token ? { token } : 'skip')
  const ensureProfile = useMutation(api.chess.ensureProfile)
  const invites = useQuery(api.chess.myInvites, token ? { token } : 'skip') ?? []
  const decline = useMutation(api.chess.decline)

  // Every student gets a friend code the first time they open the online tab.
  const needsCode = profile && !profile.code
  useEffect(() => {
    if (needsCode) ensureProfile({ token }).catch(() => {})
  }, [needsCode, ensureProfile, token])

  const mine = (g) => g.whiteId === userId || g.blackId === userId
  const waiting = lobby?.waiting ?? []
  const myGames = useQuery(api.chess.myGames, token ? { token } : 'skip') ?? []

  const onCreate = async (kind) => {
    if (kind === 'code' && !friendCode.trim()) {
      toast.error('Do‘stingizning kodini kiriting')
      return
    }
    setBusy(true)
    try {
      const [baseMin, incSec] = control.split('+').map(Number)
      const id = await create({ token, color, baseMin, incSec, kind, friendCode: kind === 'code' ? friendCode : undefined })
      if (kind === 'link') await shareText({ text: `${profile?.username ?? 'Do‘stingiz'} sizni shaxmatga taklif qilyapti (${control.replace('+', ' | ')}). Qo‘shiling:`, url: gameLink(id) })
      if (kind === 'code') toast.success('Taklif yuborildi')
      onOpen(id)
    } catch (err) {
      toast.error(errText(err, "O'yin yaratib bo'lmadi"))
    } finally {
      setBusy(false)
    }
  }

  const onJoin = async (id) => {
    try {
      await join({ token, gameId: id })
      onOpen(id)
    } catch (err) {
      toast.error(errText(err, "Qo'shilib bo'lmadi"))
    }
  }

  return (
    <div className="-mx-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 pb-2">
      {invites.length > 0 && (
        <div className={cn(CARD, 'border-[#f5b82e]/40 p-4')}>
          <div className="mb-3 flex items-center gap-2 text-[15px] font-bold text-white">
            <Inbox className="size-5 text-[#f5b82e]" /> Sizga takliflar
            <span className={cn(GOLD, 'rounded-full px-2 py-0.5 text-xs')}>{invites.length}</span>
          </div>
          <ul className="flex flex-col gap-2">
            {invites.map((inv) => (
              <li key={inv._id} className="flex items-center gap-3 rounded-[18px] bg-[#0f1322] px-3 py-2.5">
                <Avatar src={inv.fromAvatar} name={inv.from} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-semibold text-white">@{inv.from}</div>
                  <div className="flex items-center gap-1 text-xs text-[#9aa3bd]">
                    <Timer className="size-3" /> {controlLabel(inv)}
                  </div>
                </div>
                <button type="button" aria-label="Rad etish" onClick={() => decline({ token, gameId: inv._id })} className="flex size-10 items-center justify-center rounded-[13px] border border-white/10 text-[#c9cee0]">
                  <X className="size-4" />
                </button>
                <button type="button" onClick={() => onJoin(inv._id)} className={cn(GOLD, 'flex h-10 items-center gap-1.5 rounded-[13px] px-3.5 text-sm font-bold')}>
                  <Check className="size-4" /> Qabul
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {myGames.length > 0 && (
        <div className={cn(CARD, 'p-4')}>
          <div className="mb-3 flex items-center gap-2 text-[15px] font-bold text-white">
            <Swords className="size-5 text-[#f5b82e]" /> Mening o‘yinlarim
          </div>
          <ul className="flex flex-col gap-2">
            {myGames.map((g) => (
              <li key={g._id}>
                <button type="button" onClick={() => onOpen(g._id)} className="flex w-full items-center gap-3 rounded-[18px] bg-[#0f1322] px-3.5 py-3 text-left hover:bg-[#161b2e]">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-semibold text-white">
                      {g.whiteName ? `@${g.whiteName}` : '…'} <span className="font-normal text-[#6f7894]">vs</span> {g.blackName ? `@${g.blackName}` : g.invitedName ? `@${g.invitedName}` : '…'}
                    </div>
                    <div className="text-xs text-[#9aa3bd]">
                      {controlLabel(g)} · {g.status === 'waiting' ? 'raqib kutilmoqda' : `${g.moveCount} yurish`}
                    </div>
                  </div>
                  <span className={cn(GOLD, 'rounded-full px-3 py-1 text-xs font-bold')}>Davom etish</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={cn(CARD, 'flex items-center gap-3 p-4')}>
        <Avatar src={profile?.avatar} name={profile?.username} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold text-white">@{profile?.username ?? '…'}</div>
          <div className="text-xs text-[#9aa3bd]">
            Reyting <b className="text-white">{profile?.rating ?? 1200}</b> · Do‘st kodingiz
          </div>
          <div className="mt-0.5 font-mono text-[22px] leading-tight font-bold tracking-[0.12em] text-[#f5b82e]">{prettyCode(profile?.code) || '···-···'}</div>
          <XpBar xp={profile?.xp ?? 0} className="mt-2" />
        </div>
        <button
          type="button"
          aria-label="Kodni nusxalash"
          disabled={!profile?.code}
          onClick={() => navigator.clipboard?.writeText(prettyCode(profile.code)).then(() => toast.success('Kod nusxalandi'))}
          className="flex size-11 items-center justify-center rounded-[14px] border border-white/10 text-[#c9cee0] disabled:opacity-40"
        >
          <Copy className="size-[18px]" />
        </button>
        <button
          type="button"
          aria-label="Kodni ulashish"
          disabled={!profile?.code}
          onClick={() => shareText({ text: `Shaxmatda men bilan o‘yna! Mening kodim: ${prettyCode(profile.code)} (@${profile.username})`, url: `${window.location.origin}/shaxmat` })}
          className={cn(GOLD, 'flex size-11 items-center justify-center rounded-[14px] disabled:opacity-40')}
        >
          <Share2 className="size-[18px]" />
        </button>
      </div>

      <div className={cn(CARD, 'p-5')}>
        <div className="mb-1 flex items-center gap-2 text-lg font-bold text-white">
          <Swords className="size-5 text-[#f5b82e]" /> Yangi o'yin
        </div>
        <p className="mb-4 text-sm text-[#9aa3bd]">Vaqt va rangni tanlang, keyin do‘stingizni taklif qiling.</p>
        <Label>Vaqt nazorati</Label>
        <div className="mb-4 grid grid-cols-3 gap-2">
          {CONTROLS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setControl(c.id)}
              className={cn(
                'flex flex-col items-center rounded-[16px] border px-2 py-2.5 transition-colors',
                control === c.id ? cn(GOLD, 'border-transparent') : 'border-white/[0.07] bg-[#0f1322] text-[#c9cee0] hover:bg-[#161b2e]',
              )}
            >
              <span className="text-[15px] font-bold">{c.label}</span>
              <span className="text-[10px] font-semibold tracking-wide uppercase opacity-70">{c.group}</span>
            </button>
          ))}
        </div>
        <Label>Rangingiz</Label>
        <Segmented value={color} options={[{ id: 'w', label: 'Oq' }, { id: 'random', label: 'Tasodifiy' }, { id: 'b', label: 'Qora' }]} onChange={setColor} />
        <button type="button" onClick={() => onCreate('link')} disabled={busy || !token} className={cn(GOLD, 'mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-[20px] text-base font-bold disabled:opacity-50')}>
          <Link2 className="size-5" /> Havola bilan taklif qilish
        </button>
        <div className="mt-3 flex gap-2">
          <input
            value={friendCode}
            onChange={(e) => setFriendCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && onCreate('code')}
            placeholder="Do‘st kodi: ABC-123"
            maxLength={7}
            autoCapitalize="characters"
            className="h-12 min-w-0 flex-1 rounded-[16px] border border-white/[0.09] bg-[#0f1322] px-4 font-mono text-[16px] tracking-[0.1em] text-white placeholder:font-sans placeholder:tracking-normal placeholder:text-[#6f7894] focus:border-[#f5b82e]/60 focus:outline-none"
          />
          <button type="button" onClick={() => onCreate('code')} disabled={busy || !token} className="flex h-12 items-center gap-2 rounded-[16px] border border-white/10 bg-[#232a42] px-4 text-sm font-bold text-white disabled:opacity-50">
            <Send className="size-4" /> Yuborish
          </button>
        </div>
        <button type="button" onClick={() => onCreate('lobby')} disabled={busy || !token} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-[16px] text-sm font-semibold text-[#c9cee0] hover:bg-white/[0.04] disabled:opacity-50">
          <Plus className="size-4" /> Markazdagi hamma uchun ochiq taklif
        </button>
      </div>

      <div className={cn(CARD, 'p-5')}>
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[15px] font-semibold text-white">Ochiq takliflar</span>
          <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-xs font-semibold text-[#c9cee0]">{waiting.length}</span>
        </div>
        {lobby === undefined ? (
          <Empty>Yuklanmoqda…</Empty>
        ) : waiting.length === 0 ? (
          <Empty>Hozircha taklif yo'q. Birinchi bo'lib yarating!</Empty>
        ) : (
          <ul className="flex flex-col gap-2">
            {waiting.map((g) => (
              <li key={g._id} className="flex items-center gap-3 rounded-[18px] border border-white/[0.05] bg-[#0f1322] px-3.5 py-3">
                <Avatar src={g.whiteAvatar ?? g.blackAvatar} name={g.whiteName ?? g.blackName} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-semibold text-white">{g.whiteName ?? g.blackName}</div>
                  <div className="flex items-center gap-1 text-xs text-[#9aa3bd]">
                    <Timer className="size-3" /> {controlLabel(g)} · {g.whiteId ? 'Oq' : 'Qora'}
                  </div>
                </div>
                {mine(g) ? (
                  <button type="button" onClick={() => onOpen(g._id)} className="h-10 rounded-[14px] border border-white/10 px-4 text-sm font-semibold text-[#c9cee0]">Kutish</button>
                ) : (
                  <button type="button" onClick={() => onJoin(g._id)} className={cn(GOLD, 'h-10 rounded-[14px] px-4 text-sm font-bold')}>Qo'shilish</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Leaderboard token={token} userId={String(userId)} />
      <Results token={token} />
    </div>
  )
}

const REASON = { mat: 'mat', pat: 'pat', durang: 'durang', taslim: 'taslim', vaqt: 'vaqt' }

/** Center rating table: everyone sees it; games themselves stay with their two players. */
function Leaderboard({ token, userId }) {
  const rows = useQuery(api.chess.leaderboard, token ? { token } : 'skip')
  return (
    <div className={cn(CARD, 'p-5')}>
      <div className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-white">
        <Trophy className="size-4 text-[#f5b82e]" /> Reyting
      </div>
      {rows === undefined ? (
        <Empty>Yuklanmoqda…</Empty>
      ) : rows.length === 0 ? (
        <Empty>Hali onlayn o‘yin o‘ynalmagan</Empty>
      ) : (
        <ol className="flex flex-col gap-1">
          {rows.map((r, i) => (
            <li key={r.userId} className={cn('flex items-center gap-3 rounded-[14px] px-3 py-2', r.userId === userId ? 'bg-[#f5b82e]/10 ring-1 ring-[#f5b82e]/40' : 'bg-[#0f1322]')}>
              <span className={cn('w-6 text-center text-sm font-bold tabular-nums', i < 3 ? 'text-[#f5b82e]' : 'text-[#6f7894]')}>{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-white">
                @{r.username} <span className="ml-1 rounded-full bg-[#f5b82e]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#f5b82e]">{xpInfo(r.xp).level}-dr · {r.xp} XP</span>
              </span>
              <span className="text-[11px] text-[#8a93ad] tabular-nums">
                {r.wins}G · {r.losses}M · {r.draws}D
              </span>
              <span className="w-12 text-right text-[15px] font-bold text-white tabular-nums">{r.rating}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

/** Who played whom and how it ended — no board, no moves, no chat. */
function Results({ token }) {
  const rows = useQuery(api.chess.results, token ? { token } : 'skip') ?? []
  if (!rows.length) return null
  const delta = (d) => (d == null ? '' : d > 0 ? ` +${d}` : ` ${d}`)
  return (
    <div className={cn(CARD, 'p-5')}>
      <div className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-white">
        <Flag className="size-4 text-[#f5b82e]" /> So‘nggi natijalar
      </div>
      <ul className="flex flex-col gap-1">
        {rows.map((g) => (
          <li key={g._id} className="flex items-center gap-2 rounded-[14px] bg-[#0f1322] px-3 py-2 text-[13px]">
            <span className={cn('min-w-0 flex-1 truncate text-right', g.result === 'w' ? 'font-bold text-white' : 'text-[#9aa3bd]')}>
              @{g.whiteName}
              <span className={g.whiteDelta > 0 ? 'text-[#34c759]' : 'text-[#ff6b61]'}>{delta(g.whiteDelta)}</span>
            </span>
            <span className="shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] font-bold text-[#c9cee0]">
              {g.result === 'w' ? '1–0' : g.result === 'b' ? '0–1' : '½–½'}
            </span>
            <span className={cn('min-w-0 flex-1 truncate', g.result === 'b' ? 'font-bold text-white' : 'text-[#9aa3bd]')}>
              @{g.blackName}
              <span className={g.blackDelta > 0 ? 'text-[#34c759]' : 'text-[#ff6b61]'}>{delta(g.blackDelta)}</span>
            </span>
            <span className="w-12 shrink-0 text-right text-[11px] text-[#6f7894]">{REASON[g.reason] ?? ''}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Empty({ children }) {
  return <div className="rounded-[16px] bg-[#0f1322] px-3 py-5 text-center text-sm text-[#9aa3bd]">{children}</div>
}

function OnlineGame({ gameId, menuSlot, onExit, onOpen }) {
  const token = useAuthStore((s) => s.token)
  const userId = useAuthStore((s) => s.userId)
  const game = useQuery(api.chess.get, token ? { token, gameId } : 'skip')
  const move = useMutation(api.chess.move)
  const leave = useMutation(api.chess.leave)
  const join = useMutation(api.chess.join)
  const rematch = useMutation(api.chess.rematch)
  const claimTime = useMutation(api.chess.claimTime)
  const [selected, setSelected] = useState(null)
  const [pending, setPending] = useState(null)
  const [showMoves, setShowMoves] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [sync, setSync] = useState({ at: null, skew: null })

  // Server and phone clocks differ. The first load trusts the phone; every live update after
  // that arrives right after the server wrote it, so it tells us the gap.
  const updatedAt = game?.updatedAt
  if (updatedAt != null && updatedAt !== sync.at) {
    setSync({ at: updatedAt, skew: sync.at == null ? 0 : now - updatedAt })
  }
  const skew = sync.skew

  // Tick while the game is open (also while waiting), so `now` is fresh when an update lands.
  const running = game != null && game.status !== 'finished'
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(id)
  }, [running])

  // Show our own move at once; the server's answer replaces it a moment later.
  // Keep our move on the board until the server's game has moved on from the position it was
  // made in; dropping it earlier showed the old position for a frame and replayed the move.
  if (pending && game?.fen && game.fen !== pending.base) setPending(null)
  const fen = pending?.fen ?? game?.fen
  const chess = useMemo(() => (fen ? new Chess(fen) : null), [fen])

  if (game?.closed) {
    return (
      <div className={cn(CARD, 'mt-2 flex flex-col items-center gap-3 p-6 text-center')}>
        <Lock className="size-10 text-[#f5b82e]" />
        <div className="text-lg font-bold text-white">Bu do‘stona o‘yin</div>
        <div className="text-sm text-[#9aa3bd]">Uni faqat ikki o‘yinchi ko‘ra oladi.</div>
        <button type="button" onClick={onExit} className={cn(GOLD, 'mt-1 h-11 rounded-[14px] px-5 font-bold')}>
          Lobbyga qaytish
        </button>
      </div>
    )
  }

  if (game === undefined || !chess) {
    return <div className={cn(CARD, 'p-6 text-center text-sm text-[#9aa3bd]')}>O'yin yuklanmoqda…</div>
  }

  const serverNow = now - (skew ?? 0)
  const clockFor = (c) => {
    if (!game.baseMin) return null
    const stored = c === 'w' ? game.whiteMs : game.blackMs
    if (game.status !== 'active' || !game.turnStartedAt) return stored
    return chess.turn() === c && !pending ? stored - Math.max(0, serverNow - game.turnStartedAt) : stored
  }
  const turnClock = clockFor(chess.turn())
  const timeUp = game.status === 'active' && turnClock != null && turnClock <= 0

  const myColor = game.whiteId === String(userId) ? 'w' : game.blackId === String(userId) ? 'b' : null
  const myTurn = game.status === 'active' && myColor === chess.turn() && !pending
  const flipped = myColor === 'b'
  const targets = selected && myTurn ? chess.moves({ square: selected, verbose: true }).map((m) => m.to) : []
  const lastMove = pending ? { from: pending.from, to: pending.to } : game.lastFrom ? { from: game.lastFrom, to: game.lastTo } : null
  const checkSquare = chess.inCheck() ? chess.board().flat().find((p) => p && p.type === 'k' && p.color === chess.turn())?.square : null
  const captured = capturedPieces(chess)
  const material = materialDiff(chess)
  const bottom = flipped ? 'b' : 'w'
  const top = bottom === 'w' ? 'b' : 'w'

  const onSquare = async (sq) => {
    if (!myTurn) return
    if (selected && targets.includes(sq)) {
      const local = new Chess(game.fen)
      local.move({ from: selected, to: sq, promotion: 'q' })
      setPending({ fen: local.fen(), base: game.fen, from: selected, to: sq })
      setSelected(null)
      try {
        await move({ token, gameId, from: selected, to: sq, promotion: 'q' })
      } catch (err) {
        toast.error(errText(err, "Yurishni yuborib bo'lmadi"))
        setPending(null)
      }
      return
    }
    const piece = chess.get(sq)
    setSelected(piece && piece.color === myColor ? sq : null)
  }

  const onLeave = async () => {
    try {
      await leave({ token, gameId })
      if (game.status === 'waiting') onExit()
    } catch (err) {
      toast.error(errText(err, 'Amalni bajarib bo‘lmadi'))
    }
  }

  let status
  if (game.status === 'waiting')
    status = game.invitedId ? `@${game.invitedName} javobini kutyapmiz…` : game.private ? 'Do‘stingiz havolani ochishini kutyapmiz…' : 'Raqib kutilmoqda — taklif lobbyda ko‘rinib turibdi.'
  else if (game.status === 'finished') {
    const who = game.result === 'draw' ? null : game.result === myColor ? 'Siz yutdingiz 🎉' : myColor ? 'Raqib yutdi' : `${game.result === 'w' ? 'Oq' : 'Qora'} yutdi`
    if (game.reason === 'vaqt') status = game.result === 'draw' ? 'Vaqt tugadi — durang (mat qilishga dona yetmaydi).' : `Vaqt tugadi! ${who}`
    else status = game.reason === 'taslim' ? `Taslim bo'lindi. ${who}` : game.result === 'draw' ? `Durang (${game.reason}).` : `Mat! ${who}`
  } else if (!myColor) status = `Tomosha: ${chess.turn() === 'w' ? 'Oq' : 'Qora'} yuradi`
  else status = myTurn ? `Sizning navbatingiz${chess.inCheck() ? ' — shax!' : ''}` : 'Raqib o‘ylayapti…'

  const history = game.moves
  const card = (c) => {
    const name = c === 'w' ? game.whiteName : game.blackName
    return (
      <PlayerCard
        name={name ? `@${name}${c === myColor ? ' (siz)' : ''}` : game.invitedName ? `@${game.invitedName}` : 'Raqib kutilmoqda…'}
        avatar={c === 'w' ? game.whiteAvatar : game.blackAvatar}
        sub={c === 'w' ? 'Oq' : 'Qora'}
        avatarKind={name ? undefined : 'guest'}
        online={game.status === 'active' && chess.turn() === c}
        active={game.status === 'active' && chess.turn() === c}
        clockMs={game.baseMin ? clockFor(c) : undefined}
        captured={captured[c]}
        capturedColor={c === 'w' ? 'b' : 'w'}
        advantage={c === 'w' ? material : -material}
      />
    )
  }

  return (
    <>
      {timeUp && <ClaimTime key={game.moves.length} onFire={() => claimTime({ token, gameId })} />}
      <BoardArea
        top={card(top)}
        bottom={card(bottom)} flipped={flipped} overlay={
          game.status === 'finished' ? (
            <ResultOverlay
              title={status}
              text={game.rematchId && myColor ? 'Raqibingiz yana o‘ynashni taklif qilyapti' : `${history.length} yurish`}
              action={myColor ? 'Yana o‘ynash' : 'Lobbyga qaytish'}
              onAction={myColor ? () => rematch({ token, gameId }).then(onOpen).catch((err) => toast.error(errText(err, "Qayta boshlab bo'lmadi"))) : onExit}
              secondary={myColor ? 'Lobbyga qaytish' : undefined}
              onSecondary={onExit}
            />
          ) : game.status === 'waiting' && !myColor ? (
            <ResultOverlay
              title={`@${game.whiteName ?? game.blackName} sizni taklif qilmoqda`}
              text={`${controlLabel(game)} · siz ${game.whiteId ? 'qora' : 'oq'} bilan o‘ynaysiz`}
              action="Qabul qilish"
              icon={Swords}
              onAction={() => join({ token, gameId }).catch((err) => toast.error(errText(err, "Qo'shilib bo'lmadi")))}
            />
          ) : game.status === 'waiting' && game.private && !game.invitedId ? (
            <ResultOverlay
              title="Do‘stingizni kutyapmiz"
              text="Havolani yuboring — ochishi bilan o‘yin boshlanadi"
              action="Havolani ulashish"
              icon={Link2}
              onAction={() => shareText({ text: `@${game.whiteName ?? game.blackName} sizni shaxmatga taklif qilyapti (${controlLabel(game)}). Qo‘shiling:`, url: gameLink(gameId) })}
            />
          ) : null
        }>
        <Board2D board={chess.board()} flipped={flipped} selected={selected} targets={targets} lastMove={lastMove} checkSquare={checkSquare} onSquare={onSquare} />
      </BoardArea>
      {game.status !== 'finished' && (
        <div className={cn('shrink-0 text-center text-[13px] font-semibold', myTurn ? 'text-[#f5b82e]' : 'text-[#9aa3bd]')}>{status}</div>
      )}
      <ActionMenu
        slot={menuSlot}
        actions={[
          { id: 'back', icon: ArrowLeft, label: 'Lobbyga qaytish', onClick: onExit },
          { id: 'moves', icon: ListOrdered, label: `Yurishlar (${history.length})`, onClick: () => setShowMoves(true) },
          myColor && game.status !== 'finished'
            ? { id: 'resign', icon: Flag, label: game.status === 'waiting' ? 'Bekor' : 'Taslim', onClick: onLeave, primary: true }
            : { id: 'lobby', icon: Swords, label: 'Yangi o‘yin', onClick: onExit, primary: true },
          {
            id: 'share',
            icon: Share2,
            label: 'Ulashish',
            onClick: () => navigator.clipboard?.writeText(window.location.href).then(() => toast.success('Havola nusxalandi')),
          },
        ]}
      />
      {myColor && (
        <SilentBoundary>
          <ChessChat slot={menuSlot} gameId={gameId} />
        </SilentBoundary>
      )}
      <Sheet open={showMoves} title="Yurishlar" onClose={() => setShowMoves(false)}>
        {history.length === 0 ? (
          <div className="text-sm text-[#9aa3bd]">Hali yurish yo'q</div>
        ) : (
          <ol className="max-h-[50vh] overflow-y-auto rounded-[16px] bg-[#0f1322] text-sm">
            {Array.from({ length: Math.ceil(history.length / 2) }, (_, i) => (
              <li key={i} className="grid grid-cols-[3rem_1fr_1fr] px-4 py-2 odd:bg-white/[0.02]">
                <span className="text-[#6f7894] tabular-nums">{i + 1}.</span>
                <span className="font-semibold text-white">{history[2 * i]}</span>
                <span className="font-semibold text-white">{history[2 * i + 1] ?? ''}</span>
              </li>
            ))}
          </ol>
        )}
      </Sheet>
    </>
  )
}

/** Mounted once the side to move shows 0:00: asks the server to check the flag, once per move. */
function ClaimTime({ onFire }) {
  useEffect(() => {
    onFire().catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
