import { LoginForm } from '@/features/login-as-role/ui/LoginForm'
import { Segmented } from '@/shared/ui/page'
import { Moon, Monitor, Sun } from 'lucide-react'
import { useThemeStore } from '@/shared/lib/store/themeStore'

/** Sign-in: one narrow card on the canvas, the mark over it, the failure inside the card,
 * the theme at the foot. Nothing floats, nothing glows. */
export function LoginPage() {
  const choice = useThemeStore((s) => s.choice)
  const setTheme = useThemeStore((s) => s.setTheme)

  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,1fr)_520px]">
      <aside className="relative hidden overflow-hidden bg-brand p-12 text-on-brand lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-white text-brand">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <path d="M12 8v8" />
            </svg>
          </span>
          <span className="text-lg font-semibold">Coin System</span>
        </div>

        <div className="max-w-md">
          <h2 className="text-3xl leading-tight font-semibold tracking-[-0.02em]">Darsdagi har bir harakat coinga aylanadi.</h2>
          <ul className="mt-8 flex flex-col gap-4 text-sm text-white/85">
            <li className="flex gap-3"><span className="num font-semibold text-white">01</span> Ustoz darsda davomat va javoblar uchun coin beradi.</li>
            <li className="flex gap-3"><span className="num font-semibold text-white">02</span> O'quvchi uy vazifasi, test va o'yinlarda coin yig'adi.</li>
            <li className="flex gap-3"><span className="num font-semibold text-white">03</span> Yig'ilgan coin Coin Market'da sovg'aga almashtiriladi.</li>
          </ul>
        </div>

        <p className="text-xs text-white/65">© {new Date().getFullYear()} Coin System</p>
        <svg aria-hidden="true" viewBox="0 0 400 400" className="pointer-events-none absolute -right-24 -bottom-24 size-[420px] text-white/10">
          <circle cx="200" cy="200" r="190" fill="none" stroke="currentColor" strokeWidth="28" />
          <circle cx="200" cy="200" r="120" fill="none" stroke="currentColor" strokeWidth="28" />
        </svg>
      </aside>

      <main className="flex flex-col px-6">
        <div className="flex grow items-center justify-center py-12">
          <section className="w-full max-w-[360px]">
            <h1 className="text-2xl font-semibold tracking-[-0.02em]">Tizimga kirish</h1>
            <p className="mt-1 mb-6 text-sm text-muted">Login va parolni ustozingiz yoki markaz administratori beradi.</p>
            <LoginForm />
          </section>
        </div>
        <footer className="flex items-center justify-end py-6">
          <Segmented
            label="Mavzu"
            size="sm"
            value={choice}
            onChange={setTheme}
            options={[
              { value: 'light', label: <Sun aria-label="Yorug'" /> },
              { value: 'dark', label: <Moon aria-label="Qorong'i" /> },
              { value: 'system', label: <Monitor aria-label="Tizim" /> },
            ]}
          />
        </footer>
      </main>
    </div>
  )
}
