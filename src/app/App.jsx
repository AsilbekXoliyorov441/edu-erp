import { useEffect } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { ConvexProvider } from 'convex/react'
import { Button } from '@/shared/ui/button'
import { useAuthStore } from '@/entities/session/model/store'
import { useThemeStore } from '@/shared/lib/store/themeStore'
import { convexClient } from '@/shared/lib/convex/client'
import { Toaster } from '@/shared/ui/sonner'
import { TooltipProvider } from '@/shared/ui/tooltip'
import { AppRouter } from '@/app/router/AppRouter'
import { SessionBoundary } from '@/app/SessionBoundary'
import { PdpSyncToasts } from '@/features/pdp-sync/PdpSyncToasts'

function SplashScreen() {
  const hydrateError = useAuthStore((s) => s.hydrateError)
  const retry = useAuthStore((s) => s.hydrate)
  const logout = useAuthStore((s) => s.logout)

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-6">
      {hydrateError ? (
        <div role="alert" className="flex w-full max-w-[380px] flex-col gap-1 rounded-xl border border-line bg-surface p-6">
          <p className="text-base font-semibold text-fg">Serverga ulanib bo'lmadi</p>
          <p className="text-sm text-muted">Internet aloqasini tekshiring va qayta urinib ko'ring.</p>
          <div className="mt-4 flex gap-2">
            <Button onClick={retry}>Qayta urinish</Button>
            <Button
              variant="secondary"
              onClick={() => {
                logout()
                useAuthStore.setState({ hydrated: true, hydrateError: false })
              }}
            >
              Qayta kirish
            </Button>
          </div>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm text-faint" role="status">
          <span className="size-3.5 animate-spin rounded-full border-2 border-line-strong border-t-fg" aria-hidden="true" />
          Yuklanmoqda…
        </p>
      )}
    </div>
  )
}

const App = () => {
  const hydrated = useAuthStore((s) => s.hydrated)
  const hydrateAuth = useAuthStore((s) => s.hydrate)
  const token = useAuthStore((s) => s.token)
  const theme = useThemeStore((s) => s.theme)
  const choice = useThemeStore((s) => s.choice)
  const setTheme = useThemeStore((s) => s.setTheme)

  useEffect(() => {
    setTheme(choice)
    hydrateAuth()
    // Runs once on mount: applies the persisted theme and validates any stored session
    // token against the backend (entity data itself is loaded reactively per-page via
    // Convex's useQuery, so there's nothing else to hydrate up front).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <ConvexProvider client={convexClient}>
      {!hydrated ? (
        <SplashScreen />
      ) : (
        <BrowserRouter>
          <TooltipProvider delayDuration={200}>
            <SessionBoundary key={token ?? 'signed-out'}>
              <AppRouter />
            </SessionBoundary>
            <Toaster theme={theme} />
            <PdpSyncToasts />
          </TooltipProvider>
        </BrowserRouter>
      )}
    </ConvexProvider>
  )
}

export default App
