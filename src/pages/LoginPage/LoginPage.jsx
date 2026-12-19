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
    <div>
      <aside>
        <div>
          <span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="8" />
              <path d="M12 8v8" />
            </svg>
          </span>
          <span>Coin System</span>
        </div>

        <div>
          <h2>Darsdagi har bir harakat coinga aylanadi.</h2>
          <ul>
            <li><span>01</span> Ustoz darsda davomat va javoblar uchun coin beradi.</li>
            <li><span>02</span> O'quvchi uy vazifasi, test va o'yinlarda coin yig'adi.</li>
            <li><span>03</span> Yig'ilgan coin Coin Market'da sovg'aga almashtiriladi.</li>
          </ul>
        </div>

        <p>© {new Date().getFullYear()} Coin System</p>
        <svg aria-hidden="true" viewBox="0 0 400 400">
          <circle cx="200" cy="200" r="190" fill="none" stroke="currentColor" strokeWidth="28" />
          <circle cx="200" cy="200" r="120" fill="none" stroke="currentColor" strokeWidth="28" />
        </svg>
      </aside>

      <main>
        <div>
          <section>
            <h1>Tizimga kirish</h1>
            <p>Login va parolni ustozingiz yoki markaz administratori beradi.</p>
            <LoginForm />
          </section>
        </div>
        <footer>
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
