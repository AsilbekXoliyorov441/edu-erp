import { useState } from 'react'
import { createPortal } from 'react-dom'
import { BarChart3, Bot, Clock3, GraduationCap, Home, Menu, Settings, Trophy, User, X } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { PieceSvg } from './Board2D'
import { xpInfo } from './chessLogic'

/* The chess section's own look: deep navy, glassy cards, one gold accent. */
export const CARD =
  'rounded-[24px] border border-white/[0.08] bg-[linear-gradient(180deg,#1d2338_0%,#171c2e_100%)] shadow-[0_18px_40px_-22px_rgb(0_0_0/.9),inset_0_1px_0_rgb(255_255_255/.06)]'
export const GOLD = 'bg-[linear-gradient(180deg,#ffcb45_0%,#f4ab1c_100%)] text-[#17130a] shadow-[0_10px_24px_-8px_rgb(245_175_30/.65),inset_0_1px_0_rgb(255_255_255/.5)]'

export function ChessHeader({ onSettings, onStats, menuSlot }) {
  return (
    <header className="relative z-40 flex shrink-0 items-center gap-3 px-1 max-[430px]:gap-2">
      {/* The game puts its actions menu here (see ActionMenu). */}
      <div ref={menuSlot} className="flex gap-2 empty:hidden" />
      <div className="relative h-[54px] w-[40px] shrink-0 max-[430px]:h-[44px] max-[430px]:w-[30px]">
        <svg viewBox="0 0 24 14" className="absolute top-0 left-[22%] w-[48%] drop-shadow-[0_2px_4px_rgb(245_175_30/.5)]" aria-hidden="true">
          <path d="M2 12.5L1 3l5.5 4L12 1l5.5 6L23 3l-1 9.5z" fill="#f6b72a" stroke="#c98a0c" strokeWidth="1" strokeLinejoin="round" />
        </svg>
        <PieceSvg type="n" color="logo" className="absolute bottom-0 left-[-5px] size-[48px] scale-x-[-1] max-[430px]:size-[38px]" />
      </div>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[30px] leading-none font-bold tracking-[-0.01em] text-white max-[430px]:text-[24px]">Shaxmat</h1>
        <p className="mt-1 truncate text-[12.5px] font-medium text-[#9aa3bd] max-[430px]:text-[11px] [@media(max-height:640px)]:hidden">O‘yla. Yur. Yut.</p>
      </div>
      <div className="flex gap-2.5">
        <IconButton label="Sozlamalar" onClick={onSettings}>
          <Settings className="size-[19px]" />
        </IconButton>
        <IconButton label="Statistika" onClick={onStats}>
          <BarChart3 className="size-[19px]" strokeWidth={2.6} />
        </IconButton>
      </div>
    </header>
  )
}

function IconButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-[38px] items-center justify-center rounded-[12px] border border-white/[0.08] bg-[#1c2236]/90 text-white shadow-[0_10px_24px_-12px_rgb(0_0_0/.9),inset_0_1px_0_rgb(255_255_255/.07)] transition active:scale-95 hover:bg-[#232a42]"
    >
      {children}
    </button>
  )
}

/** Big faint king behind the header, as in the design. */
export function BackdropKing() {
  return (
    <div className="pointer-events-none absolute top-0 right-0 h-[150px] w-[75%] max-w-[420px] overflow-hidden" aria-hidden="true">
      <PieceSvg type="k" color="ghost" className="absolute top-[-10px] right-[17%] size-[110px] opacity-[0.8]" />
      <PieceSvg type="p" color="ghost" className="absolute top-[20px] right-[-26px] size-[76px] opacity-[0.55] blur-[1px]" />
      <PieceSvg type="p" color="ghost" className="absolute top-[34px] right-[44%] size-[54px] opacity-[0.4] blur-[1.5px]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,#141a2f_100%)]" />
    </div>
  )
}

function formatClock(ms) {
  const t = Math.max(0, ms)
  if (t < 10000) return `00:${(t / 1000).toFixed(1).padStart(4, '0')}`
  const m = Math.floor(t / 60000)
  const s = Math.floor((t % 60000) / 1000)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function ClockPill({ ms, running }) {
  const low = ms != null && ms < 20000
  return (
    <div
      className={cn(
        'flex h-[40px] shrink-0 items-center justify-center gap-2 rounded-[14px] border px-3 transition-colors',
        running && low
          ? 'border-[#ff453a]/60 bg-[#ff453a]/15 text-[#ff8a80]'
          : running
            ? 'border-[#f5b82e]/45 bg-[#0d1120] text-white shadow-[0_0_0_1px_rgb(245_184_46/.15),0_0_22px_-6px_rgb(245_184_46/.45)]'
            : 'border-white/[0.09] bg-[#0f1322] text-white',
      )}
    >
      <Clock3 className={cn('size-[17px] shrink-0', running && !low && 'text-[#f5b82e]')} strokeWidth={2.2} />
      <span className="text-[18px] leading-none font-semibold tabular-nums">{ms == null ? '--:--' : formatClock(ms)}</span>
    </div>
  )
}

export function Avatar({ src, kind, name }) {
  const ring = 'size-[42px] shrink-0 rounded-full ring-[2px] ring-[#2a3150] shadow-[0_8px_18px_-8px_rgb(0_0_0/.8)]'
  if (src) return <img src={src} alt="" className={cn(ring, 'object-cover')} />
  if (kind === 'cpu')
    return (
      <div className={cn(ring, 'flex items-center justify-center bg-[linear-gradient(160deg,#4a5274,#262c44)] text-[#c9cee0]')}>
        <Bot className="size-1/2" />
      </div>
    )
  if (kind === 'guest' || !name)
    return (
      <div className={cn(ring, 'flex items-end justify-center overflow-hidden bg-[linear-gradient(160deg,#d6d9e3,#9097ab)]')}>
        <User className="mb-[-12%] size-[80%] fill-white text-white" strokeWidth={1} />
      </div>
    )
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
  return (
    <div className={cn(ring, 'flex items-center justify-center bg-[linear-gradient(160deg,#5b6bd6,#323c8a)] text-[16px] font-bold text-white')}>
      {initials}
    </div>
  )
}

export function PlayerCard({ name, sub, online, avatar, avatarKind, clockMs, active, thinking, captured = [], capturedColor, advantage }) {
  return (
    <div className={cn(CARD, 'flex shrink-0 items-center gap-3 rounded-[18px] px-3 py-[7px] transition-shadow', active && 'shadow-[0_0_0_1px_rgb(245_184_46/.25),0_18px_40px_-22px_rgb(0_0_0/.9)]')}>
      <Avatar src={avatar} kind={avatarKind} name={name} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={cn('size-[9px] shrink-0 rounded-full', online ? 'bg-[#34c759] shadow-[0_0_10px_rgb(52_199_89/.7)]' : 'bg-[#8a91a8]')} />
          <span className="truncate text-[15px] font-semibold text-white">{name}</span>
        </div>
        <div className="mt-0.5 flex h-[18px] items-center gap-2 text-[12.5px] font-medium text-[#9aa3bd]">
          {thinking ? <span className="animate-pulse text-[#f5b82e]">o'ylayapti…</span> : <span className="shrink-0">{sub}</span>}
          {captured.length > 0 && (
            <span className="flex min-w-0 items-center overflow-hidden">
              {captured.map((t, i) => (
                <PieceSvg key={i} type={t} color={capturedColor} className="-mr-1.5 size-4 shrink-0" />
              ))}
              {advantage > 0 && <span className="ml-3 text-xs font-semibold text-[#c9cee0]">+{advantage}</span>}
            </span>
          )}
        </div>
      </div>
      {clockMs !== undefined && <ClockPill ms={clockMs} running={active} />}
    </div>
  )
}

/** Game actions behind a button at the top left, so they take no room on the screen.
 * Rendered by the game into the header's slot. */
export function ActionMenu({ slot, actions }) {
  const [open, setOpen] = useState(false)
  if (!slot) return null
  return createPortal(
    <div className="relative">
      <button
        type="button"
        aria-label="Amallar"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'flex size-[38px] items-center justify-center rounded-[12px] border transition active:scale-95',
          open ? cn(GOLD, 'border-transparent') : 'border-white/[0.08] bg-[#1c2236]/90 text-white hover:bg-[#232a42]',
        )}
      >
        {open ? <X className="size-[19px]" /> : <Menu className="size-[19px]" />}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className={cn(CARD, 'absolute top-[46px] left-0 z-50 w-[220px] rounded-[18px] p-1.5')}>
            {actions.map(({ id, icon: Icon, label, onClick, disabled, primary }) => (
              <button
                key={id}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setOpen(false)
                  onClick()
                }}
                className={cn(
                  'flex h-12 w-full items-center gap-3 rounded-[13px] px-3 text-left text-[15px] font-semibold transition disabled:opacity-35',
                  primary ? cn(GOLD, 'my-1') : 'text-[#e6e9f2] hover:bg-white/[0.06]',
                )}
              >
                <Icon className="size-[19px] shrink-0" strokeWidth={2.3} />
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>,
    slot,
  )
}

const TABS = [
  { id: 'home', label: 'Asosiy', icon: Home },
  { id: 'learn', label: 'O‘rganish', icon: GraduationCap },
  { id: 'tournaments', label: 'Onlayn', icon: Trophy },
  { id: 'stats', label: 'Statistika', icon: BarChart3 },
  { id: 'profile', label: 'Profil', icon: User },
]

export function BottomNav({ tab, onTab, badges = {} }) {
  return (
    <nav className="relative z-30 shrink-0 border-t border-white/[0.07] bg-[#11162a] pb-[max(4px,env(safe-area-inset-bottom))]">
      <div className="mx-auto grid max-w-[560px] grid-cols-5">
        {TABS.map(({ id, label, icon: Icon }) => {
          const on = tab === id
          return (
            <button key={id} type="button" onClick={() => onTab(id)} className={cn('relative flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[11.5px] font-medium transition-colors', on ? 'text-[#f5b82e]' : 'text-[#a4abc2] hover:text-white')}>
              <Icon className="size-[22px]" strokeWidth={on ? 2.4 : 2} fill={on ? 'currentColor' : 'none'} />
              {label}
              {badges[id]}
              {on && <span className="absolute bottom-0 h-[2px] w-[68%] rounded-full bg-[#f5b82e]" />}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

export function Sheet({ open, title, onClose, children }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className={cn(CARD, 'w-full max-w-[520px] rounded-b-none p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:rounded-[24px]')} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Yopish" className="flex size-9 items-center justify-center rounded-full bg-white/[0.06] text-[#c9cee0] hover:bg-white/10">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Segmented({ value, options, onChange }) {
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-[16px] border border-white/[0.06] bg-[#0f1322] p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={cn('min-h-10 rounded-[12px] px-2 text-sm font-semibold transition-colors', value === o.id ? GOLD : 'text-[#a4abc2] hover:text-white')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Label({ children, className }) {
  return <div className={cn('mb-2 text-xs font-semibold tracking-[0.08em] text-[#8a93ad] uppercase', className)}>{children}</div>
}

export function ResultOverlay({ title, text, action, onAction, secondary, onSecondary, icon: Icon = Trophy }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center rounded-[18px] bg-[#0b0f1c]/70 p-6 backdrop-blur-[3px]">
      <div className={cn(CARD, 'w-full max-w-[300px] p-6 text-center')}>
        <Icon className="mx-auto mb-3 size-10 text-[#f5b82e]" />
        <div className="text-xl font-bold text-white">{title}</div>
        {text && <div className="mt-1 text-sm text-[#9aa3bd]">{text}</div>}
        <button type="button" onClick={onAction} className={cn(GOLD, 'mt-5 h-12 w-full rounded-[16px] font-bold')}>
          {action}
        </button>
        {secondary && (
          <button type="button" onClick={onSecondary} className="mt-2 h-11 w-full rounded-[16px] border border-white/10 text-sm font-semibold text-[#c9cee0]">
            {secondary}
          </button>
        )}
      </div>
    </div>
  )
}

/** Level badge with an XP progress bar. */
export function XpBar({ xp = 0, className }) {
  const { level, into, need, pct } = xpInfo(xp)
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff3b0,#f5b82e_55%,#b07a10)] text-[13px] font-black text-[#3a2200] shadow-[0_0_0_2px_#3a2200,0_0_10px_rgb(245_184_46/.6)]">
        {level}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between text-[11px] font-semibold">
          <span className="text-white">{level}-daraja</span>
          <span className="text-[#9aa3bd] tabular-nums">
            {into}/{need} XP
          </span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#0f1322]">
          <div className={cn(GOLD, 'h-full rounded-full transition-[width] duration-700')} style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  )
}
