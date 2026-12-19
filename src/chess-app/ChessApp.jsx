import { lazy, Suspense, useEffect, useState } from 'react'
import { ConvexProvider } from 'convex/react'
import { Toaster } from 'sonner'
import { api } from '@convex/_generated/api'
import { convexClient } from '@/shared/lib/convex/client'
import { useAuthStore } from '@/entities/session/model/store'
import { InstallCard } from './InstallCard'

// The game itself is the heavy part: load it after the first screen is up.
const ChessPage = lazy(() => import('@/pages/ChessPage/ChessPage').then((m) => ({ default: m.ChessPage })))

const MEMBER_KEY = 'coin-system:token'
const GUEST_KEY = 'chess:guest-token'
const read = (k) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const write = (k, v) => {
  try {
    if (v) localStorage.setItem(k, v)
    else localStorage.removeItem(k)
  } catch {
    /* noop */
  }
}

/** Sign the chess page in with a token (a member's session or a guest's). */
function signIn(token, who) {
  useAuthStore.setState({ token, userId: who.userId, fullName: who.username, username: who.username, hydrated: true })
}

/** Use a saved session if there is one: a member of a center first, then a guest. */
async function restore() {
  for (const token of [read(MEMBER_KEY), read(GUEST_KEY)]) {
    if (!token) continue
    try {
      const who = await convexClient.query(api.chess.whoAmI, { token })
      if (who) return { token, who }
      if (token === read(GUEST_KEY)) write(GUEST_KEY, null)
    } catch {
      return { offline: true }
    }
  }
  return null
}

export function ChessApp() {
  const [phase, setPhase] = useState('loading') // loading | join | play | offline

  useEffect(() => {
    let live = true
    restore().then((r) => {
      if (!live) return
      if (r?.offline) return setPhase('offline')
      if (r) {
        signIn(r.token, r.who)
        setPhase('play')
      } else setPhase('join')
    })
    return () => {
      live = false
    }
  }, [])

  return (
    <ConvexProvider client={convexClient}>
      <main className="min-h-dvh bg-[#11162a] text-white">
        {phase === 'loading' && <Splash text="Yuklanmoqda…" />}
        {phase === 'offline' && <Splash text="Internetga ulanib bo‘lmadi. Aloqani tekshirib, sahifani yangilang." />}
        {phase === 'join' && (
          <JoinScreen
            onJoined={(token, who) => {
              write(GUEST_KEY, token)
              signIn(token, who)
              setPhase('play')
            }}
          />
        )}
        {phase === 'play' && (
          <Suspense fallback={<Splash text="O‘yin yuklanmoqda…" />}>
            <ChessPage standalone />
          </Suspense>
        )}
      </main>
      <Toaster theme="dark" position="top-center" />
    </ConvexProvider>
  )
}

function Splash({ text }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="text-[30px] font-bold text-[#f5b82e]">♞ Shaxmat</div>
      <p className="text-[15px] font-semibold text-[#c9cee0]">{text}</p>
    </div>
  )
}

function JoinScreen({ onJoined }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const valid = /^[a-zA-Z0-9_.]{3,20}$/.test(name.trim().replace(/^@/, ''))

  const submit = async (e) => {
    e.preventDefault()
    if (!valid || busy) return
    setBusy(true)
    setError('')
    try {
      const r = await convexClient.mutation(api.chess.guestJoin, { username: name })
      onJoined(r.token, { userId: r.userId, username: r.username })
    } catch (err) {
      setError(err?.data ?? err?.message ?? 'Xatolik yuz berdi, qayta urinib ko‘ring')
      setBusy(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[radial-gradient(120%_60%_at_100%_0%,#1f2742_0%,#11162a_55%,#0d1120_100%)] px-5 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 text-center">
          <div className="text-[44px] leading-none" aria-hidden="true">
            ♞
          </div>
          <h1 className="mt-3 text-[30px] font-extrabold tracking-tight">Shaxmat</h1>
          <p className="mt-2 text-[15px] text-[#c9cee0]">Adolat va Zulmat jangi. Do‘stlaring bilan o‘yna, kompyuter bilan mashq qil, XP yig‘.</p>
        </div>
        <form onSubmit={submit} className="rounded-[22px] border border-white/[0.08] bg-[#171c2e] p-5 shadow-[0_24px_60px_-30px_rgb(0_0_0/.9)]">
          <label htmlFor="username" className="text-[14px] font-semibold text-white">
            Username kiriting
          </label>
          <div className="mt-2 flex h-[52px] items-center rounded-[14px] border border-white/[0.1] bg-[#0f1322] px-3 focus-within:border-[#f5b82e]">
            <span className="text-[17px] font-semibold text-[#9aa3bd]">@</span>
            <input
              id="username"
              autoFocus
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={21}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setError('')
              }}
              placeholder="masalan: ali_2010"
              className="h-full min-w-0 flex-1 bg-transparent px-1.5 text-[17px] text-white outline-none placeholder:text-[#6f7894]"
            />
          </div>
          <p className={error ? 'mt-2 text-[13px] font-medium text-[#ff6b61]' : 'mt-2 text-[13px] text-[#9aa3bd]'} role={error ? 'alert' : undefined}>
            {error || '3–20 ta belgi: lotin harflari, raqamlar, _ yoki . Boshqalarnikiga o‘xshamasin.'}
          </p>
          <button
            type="submit"
            disabled={!valid || busy}
            className="mt-4 h-[52px] w-full rounded-[16px] bg-[linear-gradient(180deg,#ffcb45_0%,#f4ab1c_100%)] text-[16px] font-bold text-[#17130a] shadow-[0_10px_24px_-8px_rgb(245_175_30/.65)] disabled:opacity-50"
          >
            {busy ? 'Tekshirilmoqda…' : 'O‘ynashni boshlash'}
          </button>
        </form>
        <InstallCard />
        <p className="mt-5 text-center text-[13px] text-[#9aa3bd]">
          O‘quv markazi o‘quvchisimisiz?{' '}
          <a href="/login" className="font-semibold text-[#f5b82e] underline-offset-2 hover:underline">
            Hisobingiz bilan kiring
          </a>
        </p>
      </div>
    </div>
  )
}
