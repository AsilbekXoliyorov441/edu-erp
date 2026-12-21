import { useEffect, useRef, useState } from 'react'
import { Component } from 'react'
import { useMutation, useQuery } from 'convex/react'
import { toast } from 'sonner'
import { WifiOff } from 'lucide-react'
import { SilentBoundary } from '@/shared/ui/silent-boundary'
import { api } from '@convex/_generated/api'
import { Chess } from 'chess.js'
import { Flag, Lightbulb, Play, RotateCw, Undo2 } from 'lucide-react'
import { useAuthStore } from '@/entities/session/model/store'
import { cn } from '@/shared/lib/utils'
import { Board2D, BoardArea } from './Board2D'
import { ActionMenu, Avatar, BackdropKing, BottomNav, CARD, ChessHeader, GOLD, Label, PlayerCard, ResultOverlay, Segmented, Sheet, XpBar } from './chessUi'
import { thinkMove } from './aiClient'
import { LEVELS, capturedPieces, materialDiff, moveAnimMs, readStats, recordResult } from './chessLogic'
import { OnlineChess } from './OnlineChess'
import { usePieceTheme } from './pieceTheme'
import { ChessChat } from './ChessChat'
import { LearnView } from './LearnView'
import { InstallCard } from '@/chess-app/InstallCard'

const TIME_OPTIONS = [
  { id: 0, label: 'Yo‘q' },
  { id: 3, label: '3 daq' },
  { id: 5, label: '5 daq' },
  { id: 10, label: '10 daq' },
]

/** The chess section: its own dark screen with a header, the game and a tab bar. */
export function ChessPage({ standalone = false }) {
  const [tab, setTab] = useState(() => (new URLSearchParams(window.location.search).get('game') ? 'tournaments' : 'home'))
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [menuSlot, setMenuSlot] = useState(null)
  const [settings, setSettings] = useState({ mode: 'ai', level: 2, color: 'w', minutes: 10 })

  return (
    <div className={cn('relative isolate flex min-h-[520px]', standalone ? 'h-dvh pt-[env(safe-area-inset-top)]' : 'h-[calc(100dvh-56px)]', 'flex-col overflow-hidden bg-[radial-gradient(120%_60%_at_100%_0%,#1f2742_0%,#11162a_55%,#0d1120_100%)] text-white')}>
      <BackdropKing />
      <div className="relative mx-auto flex min-h-0 w-full max-w-[560px] flex-1 flex-col gap-2.5 px-3 pt-2.5 pb-2.5">
        <ChessHeader menuSlot={setMenuSlot} onSettings={() => setSettingsOpen(true)} onStats={() => setTab('stats')} />
        {/* New settings → a new game (fresh component). */}
        {tab === 'home' && <LocalGame key={JSON.stringify(settings)} settings={settings} menuSlot={menuSlot} />}
        {tab === 'tournaments' && (
          <OnlineBoundary>
            <OnlineChess menuSlot={menuSlot} />
          </OnlineBoundary>
        )}
        {tab === 'learn' && <LearnView menuSlot={menuSlot} />}
        {tab === 'stats' && <Scroll><StatsView /></Scroll>}
        {tab === 'profile' && <Scroll><ProfileView settings={settings} standalone={standalone} onEdit={() => setSettingsOpen(true)} /></Scroll>}
      </div>
      <BottomNav
        tab={tab}
        onTab={setTab}
        badges={{
          // A failing server call must not take the whole game down with it.
          tournaments: (
            <SilentBoundary>
              <InviteBadge />
            </SilentBoundary>
          ),
        }}
      />

      <Sheet open={settingsOpen} title="O'yin sozlamalari" onClose={() => setSettingsOpen(false)}>
        <SettingsForm
          value={settings}
          onSave={(v) => {
            setSettings(v)
            setSettingsOpen(false)
            setTab('home')
          }}
        />
      </Sheet>
    </div>
  )
}

/** Challenges from friends, as a red count on the online tab. */
function InviteBadge() {
  const token = useAuthStore((s) => s.token)
  const invites = useQuery(api.chess.myInvites, token ? { token } : 'skip') ?? []
  if (!invites.length) return null
  return (
    <span className="absolute top-1.5 left-[56%] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#ff453a] px-1 text-[11px] font-bold text-white ring-2 ring-[#11162a]">
      {invites.length}
    </span>
  )
}

/** The online tab needs the server; if it fails, say so there and keep the rest working. */
class OnlineBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error(error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className={cn(CARD, 'mt-2 flex flex-col items-center gap-3 p-6 text-center')}>
        <WifiOff className="size-10 text-[#f5b82e]" />
        <div className="text-lg font-bold text-white">Onlayn o‘yin hozircha ishlamayapti</div>
        <div className="text-sm text-[#9aa3bd]">Server bilan bog‘lanib bo‘lmadi. Kompyuterga qarshi o‘ynab turing yoki birozdan keyin qayta urinib ko‘ring.</div>
        <button type="button" onClick={() => this.setState({ failed: false })} className={cn(GOLD, 'mt-1 h-11 rounded-[14px] px-5 font-bold')}>
          Qayta urinish
        </button>
      </div>
    )
  }
}

/** Tabs taller than the screen scroll inside, between the header and the tab bar. */
function Scroll({ children }) {
  return <div className="-mx-3 min-h-0 flex-1 overflow-y-auto px-3 pb-2">{children}</div>
}

function SettingsForm({ value, onSave }) {
  const [v, setV] = useState(value)
  const set = (patch) => setV((s) => ({ ...s, ...patch }))
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Label>Rejim</Label>
        <Segmented value={v.mode} options={[{ id: 'ai', label: 'Kompyuter' }, { id: 'pvp', label: 'Ikki kishi' }]} onChange={(mode) => set({ mode })} />
      </div>
      {v.mode === 'ai' && (
        <>
          <div>
            <Label>Daraja</Label>
            <Segmented value={v.level} options={LEVELS} onChange={(level) => set({ level })} />
          </div>
          <div>
            <Label>Rangingiz</Label>
            <Segmented value={v.color} options={[{ id: 'w', label: 'Oq' }, { id: 'b', label: 'Qora' }]} onChange={(color) => set({ color })} />
          </div>
        </>
      )}
      <PieceThemePicker />
      <div>
        <Label>Vaqt</Label>
        <Segmented value={v.minutes} options={TIME_OPTIONS} onChange={(minutes) => set({ minutes })} />
      </div>
      <button type="button" onClick={() => onSave(v)} className={cn(GOLD, 'mt-1 h-12 rounded-[16px] font-bold')}>
        Yangi o'yinni boshlash
      </button>
    </div>
  )
}

/** Warriors or classic pieces; applies at once, without restarting the game. */
function PieceThemePicker() {
  const theme = usePieceTheme((st) => st.theme)
  const setTheme = usePieceTheme((st) => st.setTheme)
  const sound = usePieceTheme((st) => st.sound)
  const setSound = usePieceTheme((st) => st.setSound)
  return (
    <>
      <div>
        <Label>Donalar</Label>
        <Segmented value={theme} options={[{ id: 'hero', label: '⚔️ Jangchilar' }, { id: 'legend', label: '🛡️ Afsonaviy' }, { id: 'classic', label: '♞ Klassik' }]} onChange={setTheme} />
      </div>
      <div>
        <Label>Ovoz</Label>
        <Segmented value={sound ? 'on' : 'off'} options={[{ id: 'on', label: '🔊 Yoqilgan' }, { id: 'off', label: '🔇 O‘chirilgan' }]} onChange={(v) => setSound(v === 'on')} />
      </div>
    </>
  )
}

function freshClocks(minutes) {
  return minutes ? { w: minutes * 60000, b: minutes * 60000, since: null } : null
}

function LocalGame({ settings, menuSlot }) {
  const fullName = useAuthStore((s) => s.fullName)
  const { mode, level, minutes } = settings
  const playerColor = mode === 'ai' ? settings.color : 'w'
  const [game, setGame] = useState(() => new Chess())
  const [, setTick] = useState(0)
  const [selected, setSelected] = useState(null)
  const [lastMove, setLastMove] = useState(null)
  const [hint, setHint] = useState(null)
  const [resigned, setResigned] = useState(null)
  const [clocks, setClocks] = useState(() => freshClocks(minutes))
  const [now, setNow] = useState(() => Date.now())
  const [rating, setRating] = useState(() => readStats().rating)
  const token = useAuthStore((s) => s.token)
  const awardAiXp = useMutation(api.chess.awardAiXp)
  const recorded = useRef(false)
  const userId = String(useAuthStore((s) => s.userId))
  const [chat, setChat] = useState([])

  /** The computer chats back a little, so the game against it has a chat too. */
  const say = (from, text) =>
    setChat((list) => [...list, { _id: `${Date.now()}-${list.length}`, userId: from, name: from === 'cpu' ? 'kompyuter' : 'siz', text, createdAt: Date.now() }])
  const sendChat = (text) => {
    say(userId, text)
    if (mode !== 'ai') return
    const pick = (a) => a[Math.floor(Math.random() * a.length)]
    const reply = /gg/i.test(text)
      ? 'GG! 🤝'
      : /salom|assalom|hi/i.test(text)
        ? pick(['Salom! 👋', 'Vaalaykum assalom! Omad 🤝'])
        : pick(['😂', 'Hmm… o‘ylab ko‘raman 🤔', 'Zo‘r yurish!', 'Endi navbat menda 😎', '🔥', 'Qiziq…', 'Omad!'])
    setTimeout(() => say('cpu', reply), 900 + Math.random() * 900)
  }
  useEffect(() => {
    if (mode !== 'ai') return
    const id = setTimeout(() => say('cpu', 'Salom! Omad 🤝'), 1800)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const reset = () => {
    setGame(new Chess())
    setSelected(null)
    setLastMove(null)
    setHint(null)
    setResigned(null)
    setClocks(freshClocks(minutes))
    recorded.current = false
  }

  const refresh = () => setTick((t) => t + 1)
  const turn = game.turn()
  const shown = (c) => (clocks ? clocks[c] - (clocks.since && turn === c ? now - clocks.since : 0) : undefined)
  const flagged = clocks && !game.isGameOver() && !resigned && shown(turn) <= 0 ? turn : null
  const over = game.isGameOver() || !!resigned || !!flagged
  const aiTurn = mode === 'ai' && !over && turn !== playerColor
  const flipped = mode === 'ai' && playerColor === 'b'

  useEffect(() => {
    if (!clocks?.since || over) return
    const id = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(id)
  }, [clocks?.since, over])

  /** Play a move and run the clocks: the mover's time stops, the other side's starts. */
  const play = (m) => {
    const t = Date.now()
    const mover = game.turn()
    const done = game.move(m)
    setLastMove({ from: done.from, to: done.to })
    setHint(null)
    if (clocks) {
      setClocks((c) => ({ ...c, [mover]: c.since ? c[mover] - (t - c.since) : c[mover], since: t }))
      setNow(t)
    }
    refresh()
  }

  const fen = game.fen()
  useEffect(() => {
    if (!aiTurn) return
    // Think in a worker while the last move is still animating; play once both are done.
    let live = true
    const wait = new Promise((r) => setTimeout(r, 350 + moveAnimMs(game.history({ verbose: true }).at(-1))))
    Promise.all([thinkMove(fen, level), wait]).then(([m]) => {
      if (live && m) play(m)
    })
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiTurn, fen, level])

  // Who won, from the player's side (AI mode only), once per game.
  let winner = null
  if (game.isCheckmate()) winner = turn === 'w' ? 'b' : 'w'
  else if (resigned) winner = resigned === 'w' ? 'b' : 'w'
  else if (flagged) winner = flagged === 'w' ? 'b' : 'w'
  useEffect(() => {
    if (!over || mode !== 'ai' || recorded.current) return
    recorded.current = true
    const score = winner == null ? 0.5 : winner === playerColor ? 1 : 0
    // External store (this device's storage), then show the new rating.
    const next = recordResult(score, LEVELS.find((l) => l.id === level).elo)
    const id = setTimeout(() => setRating(next.rating), 0)
    if (token) {
      awardAiXp({ token, score, moves: game.history().length })
        .then((gain) => gain > 0 && toast.success(`+${gain} XP`))
        .catch(() => {})
    }
    return () => clearTimeout(id)
  }, [over, mode, winner, playerColor, level, token, awardAiXp, game])

  const targets = selected && !over && !aiTurn ? game.moves({ square: selected, verbose: true }).map((m) => m.to) : []
  const checkSquare = game.inCheck() ? game.board().flat().find((p) => p && p.type === 'k' && p.color === turn)?.square : null

  const onSquare = (sq) => {
    if (over || aiTurn) return
    if (selected && targets.includes(sq)) {
      play({ from: selected, to: sq, promotion: 'q' })
      setSelected(null)
      return
    }
    const piece = game.get(sq)
    setSelected(piece && piece.color === turn ? sq : null)
  }

  const undo = () => {
    game.undo()
    if (mode === 'ai' && game.turn() !== playerColor) game.undo()
    setSelected(null)
    setLastMove(null)
    setHint(null)
    refresh()
  }

  const showHint = () => {
    thinkMove(fen, 2).then((m) => m && setHint({ from: m.from, to: m.to }))
  }

  const captured = capturedPieces(game)
  const material = materialDiff(game)
  const bottom = flipped ? 'b' : 'w'
  const top = bottom === 'w' ? 'b' : 'w'
  const lvl = LEVELS.find((l) => l.id === level)

  const info = (c) => {
    if (mode === 'pvp') return { name: c === 'w' ? 'Oq' : 'Qora', sub: c === 'w' ? '1-o‘yinchi' : '2-o‘yinchi', avatarKind: 'guest' }
    if (c === playerColor) return { name: fullName || 'Siz', sub: `${rating} ELO` }
    return { name: `Kompyuter · ${lvl.label}`, sub: `${lvl.elo} ELO`, avatarKind: 'cpu' }
  }

  const card = (c) => (
    <PlayerCard
      {...info(c)}
      online={!over && turn === c}
      active={!over && turn === c}
      thinking={aiTurn && turn === c}
      clockMs={clocks ? shown(c) : undefined}
      captured={captured[c]}
      capturedColor={c === 'w' ? 'b' : 'w'}
      advantage={c === 'w' ? material : -material}
    />
  )

  let result = null
  if (over) {
    const why = flagged ? 'Vaqt tugadi' : resigned ? 'Taslim' : game.isCheckmate() ? 'Mat' : game.isStalemate() ? 'Pat' : 'Durang'
    if (winner == null) result = { title: 'Durang', text: why }
    else if (mode === 'ai') result = { title: winner === playerColor ? 'Siz yutdingiz! 🎉' : 'Kompyuter yutdi', text: why }
    else result = { title: `${winner === 'w' ? 'Oq' : 'Qora'} yutdi`, text: why }
  }

  return (
    <>
      <BoardArea
        top={card(top)}
        bottom={card(bottom)}
        flipped={flipped}
        overlay={result && <ResultOverlay title={result.title} text={`${result.text} · ${game.history().length} yurish`} action="Yana o'ynash" onAction={reset} />}
      >
        <Board2D board={game.board()} flipped={flipped} selected={selected} targets={targets} lastMove={lastMove} checkSquare={checkSquare} hint={hint} onSquare={onSquare} />
      </BoardArea>
      <ActionMenu
        slot={menuSlot}
        actions={[
          { id: 'undo', icon: Undo2, label: 'Yurishni qaytarish', onClick: undo, disabled: game.history().length === 0 || aiTurn || over },
          { id: 'restart', icon: RotateCw, label: 'Qaytadan boshlash', onClick: reset },
          over
            ? { id: 'play', icon: Play, label: 'Yangi o‘yin', onClick: reset, primary: true }
            : { id: 'resign', icon: Flag, label: 'Taslim bo‘lish', onClick: () => setResigned(mode === 'ai' ? playerColor : turn), primary: true },
          { id: 'hint', icon: Lightbulb, label: 'Maslahat', onClick: showHint, disabled: over || aiTurn },
        ]}
      />
      {mode === 'ai' && <ChessChat slot={menuSlot} local={{ messages: chat, send: sendChat }} />}
    </>
  )
}

function StatsView() {
  const [s] = useState(readStats)
  const total = s.wins + s.losses + s.draws
  const pct = total ? Math.round((s.wins / total) * 100) : 0
  const tiles = [
    { label: 'Reyting', value: s.rating, gold: true },
    { label: 'G‘alaba', value: s.wins },
    { label: 'Mag‘lubiyat', value: s.losses },
    { label: 'Durang', value: s.draws },
  ]
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className={cn(CARD, 'p-5')}>
            <div className="text-sm font-medium text-[#9aa3bd]">{t.label}</div>
            <div className={cn('mt-1 text-3xl font-extrabold tabular-nums', t.gold ? 'text-[#f5b82e]' : 'text-white')}>{t.value}</div>
          </div>
        ))}
      </div>
      <div className={cn(CARD, 'p-5')}>
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="font-semibold text-white">G‘alaba foizi</span>
          <span className="text-[#9aa3bd]">{total} o‘yin</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-[#0f1322]">
          <div className={cn(GOLD, 'h-full rounded-full')} style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 text-2xl font-bold text-white">{pct}%</div>
      </div>
      <div className={cn(CARD, 'p-5')}>
        <div className="mb-3 text-sm font-semibold text-white">So‘nggi o‘yinlar</div>
        {s.history.length === 0 ? (
          <div className="text-sm text-[#9aa3bd]">Kompyuterga qarshi o‘ynang — natijalar shu yerda chiqadi.</div>
        ) : (
          <ul className="flex flex-col divide-y divide-white/[0.06]">
            {s.history.slice(0, 10).map((h) => (
              <li key={h.at} className="flex items-center justify-between py-2.5 text-sm">
                <span className={cn('font-semibold', h.score === 1 ? 'text-[#34c759]' : h.score === 0 ? 'text-[#ff6b61]' : 'text-[#c9cee0]')}>
                  {h.score === 1 ? 'G‘alaba' : h.score === 0 ? 'Mag‘lubiyat' : 'Durang'}
                </span>
                <span className="text-[#9aa3bd]">raqib {h.opponentElo}</span>
                <span className="font-semibold text-white tabular-nums">{h.rating}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="px-1 text-xs text-[#6f7894]">Statistika va reyting shu qurilmada saqlanadi (kompyuterga qarshi o‘yinlar).</p>
    </div>
  )
}

function ProfileView({ settings, standalone, onEdit }) {
  const fullName = useAuthStore((s) => s.fullName)
  const token = useAuthStore((s) => s.token)
  const userId = useAuthStore((s) => s.userId)
  const me = useQuery(api.chess.myProfile, token ? { token } : 'skip')
  const board = useQuery(api.chess.leaderboard, token ? { token } : 'skip')
  const xp = me?.xp ?? 0
  const [s] = useState(readStats)
  const lvl = LEVELS.find((l) => l.id === settings.level)
  const games = (me?.wins ?? 0) + (me?.losses ?? 0) + (me?.draws ?? 0)
  const winPct = games ? Math.round(((me?.wins ?? 0) / games) * 100) : 0
  const rankIdx = board ? board.findIndex((r) => r.userId === userId) : -1
  const rank = rankIdx >= 0 ? `${rankIdx + 1}-o‘rin` : games ? '20+' : '—'
  return (
    <div className="flex flex-col gap-4">
      {/* who I am, my level */}
      <div className={cn(CARD, 'relative overflow-hidden p-5')}>
        <div className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-[#f5b82e]/10 blur-2xl" />
        <div className="flex items-center gap-3.5">
          <Avatar src={me?.avatar} name={fullName || me?.username} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[17px] font-bold text-white">{fullName || 'Siz'}</div>
            {me?.username && <div className="truncate text-[13px] text-[#9aa3bd]">@{me.username}</div>}
          </div>
          <div className="text-right">
            <div className="text-[11px] font-medium text-[#9aa3bd]">Reyting</div>
            <div className="text-[28px] leading-none font-extrabold text-[#f5b82e] tabular-nums">{me?.rating ?? 1200}</div>
          </div>
        </div>
        <XpBar xp={xp} className="mt-4" />
      </div>
      {/* ratings */}
      <div className="grid grid-cols-3 gap-3">
        {[
          ['Onlayn reyting', me?.rating ?? 1200, true],
          ['Markazda', rank, false],
          ['Kompyuterga qarshi', s.rating, false],
        ].map(([k, v, gold]) => (
          <div key={k} className={cn(CARD, 'px-3 py-4 text-center')}>
            <div className={cn('text-[22px] leading-tight font-extrabold tabular-nums', gold ? 'text-[#f5b82e]' : 'text-white')}>{v}</div>
            <div className="mt-1 text-[11px] leading-tight font-medium text-[#9aa3bd]">{k}</div>
          </div>
        ))}
      </div>
      {/* online record */}
      <div className={cn(CARD, 'p-5')}>
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="font-semibold text-white">Onlayn natijalar</span>
          <span className="text-[#9aa3bd]">{games} o‘yin · {winPct}% g‘alaba</span>
        </div>
        <div className="flex h-3 overflow-hidden rounded-full bg-[#0f1322]">
          {games > 0 && (
            <>
              <div className="h-full bg-[#34c759]" style={{ width: `${((me?.wins ?? 0) / games) * 100}%` }} />
              <div className="h-full bg-[#8a93ad]" style={{ width: `${((me?.draws ?? 0) / games) * 100}%` }} />
              <div className="h-full bg-[#ff6b61]" style={{ width: `${((me?.losses ?? 0) / games) * 100}%` }} />
            </>
          )}
        </div>
        <div className="mt-3 grid grid-cols-3 text-center text-[13px]">
          <span><b className="block text-lg text-[#34c759]">{me?.wins ?? 0}</b><span className="text-[#9aa3bd]">G‘alaba</span></span>
          <span><b className="block text-lg text-[#c9cee0]">{me?.draws ?? 0}</b><span className="text-[#9aa3bd]">Durang</span></span>
          <span><b className="block text-lg text-[#ff6b61]">{me?.losses ?? 0}</b><span className="text-[#9aa3bd]">Mag‘lubiyat</span></span>
        </div>
      </div>
      <div className="px-1 text-[13px] font-semibold text-[#9aa3bd]">O‘yin sozlamalari</div>
      <div className={cn(CARD, 'divide-y divide-white/[0.06] px-5')}>
        {[
          ['Rejim', settings.mode === 'ai' ? 'Kompyuterga qarshi' : 'Ikki kishi'],
          ['Daraja', settings.mode === 'ai' ? lvl.label : '—'],
          ['Rang', settings.mode === 'ai' ? (settings.color === 'w' ? 'Oq' : 'Qora') : '—'],
          ['Vaqt', settings.minutes ? `${settings.minutes} daqiqa` : 'Cheklanmagan'],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between py-4 text-[15px]">
            <span className="text-[#9aa3bd]">{k}</span>
            <span className="font-semibold text-white">{v}</span>
          </div>
        ))}
      </div>
      <button type="button" onClick={onEdit} className={cn(GOLD, 'h-14 rounded-[20px] text-base font-bold')}>
        <Flag className="mr-2 inline size-5" /> Sozlamalarni o‘zgartirish
      </button>
      {standalone ? (
        <>
          <InstallCard />
          {token?.startsWith('cg_') && (
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('chess:guest-token')
                window.location.reload()
              }}
              className="h-12 rounded-[16px] border border-white/10 text-[14px] font-semibold text-[#c9cee0]"
            >
              Boshqa username bilan kirish
            </button>
          )}
        </>
      ) : (
        <a href="/chess/" className="flex h-12 items-center justify-center gap-2 rounded-[16px] border border-[#f5b82e]/30 bg-[#f5b82e]/[0.08] text-[14px] font-semibold text-[#f5b82e]">
          📲 Shaxmatni alohida ilova sifatida ochish
        </a>
      )}
    </div>
  )
}
