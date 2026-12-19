import { useMemo } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, Moon, Sun } from 'lucide-react'
import { AppShell } from '@/shared/kit/components/layout/AppShell'
import { PageHeader } from '@/shared/kit/components/layout/Page'
import { Crumbs } from '@/shared/kit/components/layout/Crumbs'
import { activeItem } from '@/shared/kit/components/layout/nav'
import { PageTransition } from '@/app/layout/PageTransition'
import { LiveGameBanner } from '@/widgets/LiveGameBanner/LiveGameBanner'
import { LessonQuizBanner } from '@/widgets/LessonQuizBanner/LessonQuizBanner'
import { TownDealBanner } from '@/widgets/TownDealBanner/TownDealBanner'
import { NotificationBell } from '@/widgets/Notifications/NotificationBell'
import { NAV_GROUPS, NAV_ITEMS } from '@/widgets/Sidebar/navItems'
import { useNavBadges } from '@/widgets/Sidebar/useNavBadges'
import { SilentBoundary } from '@/shared/ui/silent-boundary'
import { useAuthStore } from '@/entities/session/model/store'
import { useBreadcrumbStore } from '@/shared/lib/store/breadcrumbStore'
import { useThemeStore } from '@/shared/lib/store/themeStore'
import { ROLES, ROUTES, TENANT_ROLES } from '@/shared/config/constants'
import { cn } from '@/shared/lib/utils'

const ROLE_LABELS = {
  [TENANT_ROLES.DIRECTOR]: 'Direktor',
  [TENANT_ROLES.EDU_ADMIN]: 'Administrator',
  [TENANT_ROLES.TEACHER]: "O'qituvchi",
}

const WORDS = {
  search: 'Qidirish',
  sections: "Bo'limlar",
  theme: 'Mavzu',
  light: "Yorug'",
  dark: "Qorong'i",
  system: 'Tizim',
  language: 'Til',
  signOut: 'Chiqish',
  menu: 'Menyu',
  fold: "Yon panelni yig'ish",
  palette: {
    placeholder: "Sahifa yoki amalni yozing…",
    pages: 'Sahifalar',
    actions: 'Amallar',
    nothing: 'Hech narsa topilmadi',
    move: 'tanlash',
    choose: 'ochish',
    close: 'yopish',
  },
}

/** Pages that are not in the sidebar, by address: what the bar calls them. */
function detailCrumb(pathname) {
  if (pathname.startsWith('/oquvchi/')) return "O'quvchi"
  if (pathname.endsWith('/yechish')) return 'Test topshirish'
  if (pathname.startsWith('/testlar/')) return 'Mavzu'
  if (pathname === ROUTES.TOWN) return 'Shaharcha'
  if (pathname.startsWith('/oyinlar/')) return "Jonli o'yin"
  if (pathname === ROUTES.LESSON_QUIZ) return 'Darsdagi savollar'
  return null
}

/** Title and one line for pages that do not draw their own header. `student` overrides for students. */
const PAGE_META = {
  [ROUTES.PLATFORM_ADMIN]: { title: 'Markazlar', text: "O'quv markazlari, ularning direktorlari va obuna muddati." },
  [ROUTES.TESTS]: { title: 'Testlar', text: 'Mavzular bo‘yicha testlar: guruhga ulang, natijalarni ko‘ring.', student: 'Sizga ochilgan testlar. Yechib, coin ishlang.' },
  [ROUTES.HOMEWORK]: { title: 'Uy vazifalari', text: 'Har darsdan keyingi vazifa: muddatidan oldin topshiring.' },
  [ROUTES.GAMES]: { title: "O'yinlar", text: "Jonli o'yinlar va coin reytingi.", student: "Ustoz ochgan jonli o'yinlar va coin reytingi." },
  [ROUTES.COIN_MARKET]: { title: 'Coin Market', text: 'Coinga almashtiriladigan sovg‘alar va ularning narxi.', student: 'Ishlagan coinlaringizni sovg‘aga almashtiring.' },
  [ROUTES.ORDERS]: { title: 'Buyurtmalar', text: 'O‘quvchilar so‘ragan sovg‘alar: tasdiqlang yoki rad eting.', student: 'Siz so‘ragan sovg‘alar va ularning holati.' },
  [ROUTES.LEADERBOARD]: { title: 'Reyting', text: 'Kim qancha coin ishlagani, guruh va davr bo‘yicha.' },
  [ROUTES.TEACHERS_DASHBOARD]: { title: 'Ustozlar hisoboti', text: 'Har bir ustoz bergan coinlar va ularning puldagi qiymati.' },
  [ROUTES.INSURANCE]: { title: "Sug'urta da'volari", text: 'Shaharchadagi sug‘urta da’volari: ko‘rib chiqing va qaror bering.' },
  [ROUTES.TEACHERS_MANAGEMENT]: { title: 'Ustozlar', text: 'Markaz ustozlari, ularning kirish ma’lumotlari va huquqlari.' },
  [ROUTES.SETTINGS]: { title: 'Sozlamalar', text: 'Profil, coin narxi va ma’lumotlarni eksport qilish. Mavzu yon panel pastida.' },
}

/** Full-bleed pages: the 3D town and a live game fill the space under the bar. */
function isFullBleed(pathname) {
  return pathname === ROUTES.TOWN || pathname === ROUTES.CHESS || (pathname.startsWith('/oyinlar/') && pathname !== ROUTES.GAMES)
}

export function AppLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const role = useAuthStore((s) => s.role)
  const tenantRole = useAuthStore((s) => s.tenantRole)
  const isSuperAdmin = useAuthStore((s) => s.isSuperAdmin)
  const fullName = useAuthStore((s) => s.fullName)
  const centerName = useAuthStore((s) => s.centerName)
  const logout = useAuthStore((s) => s.logout)
  const choice = useThemeStore((s) => s.choice)
  const theme = useThemeStore((s) => s.theme)
  const setTheme = useThemeStore((s) => s.setTheme)
  const trail = useBreadcrumbStore((s) => s.trail)
  const badges = useNavBadges()

  const groups = useMemo(() => {
    const items = NAV_ITEMS.filter((item) => item.roles.includes(role) && (!item.superAdminOnly || isSuperAdmin))
    return NAV_GROUPS.map((group) => ({
      id: group.id,
      label: group.label,
      items: items
        .filter((item) => item.group === group.id)
        .map((item) => ({
          id: item.to,
          label: item.label,
          href: item.to,
          icon: item.icon,
          keywords: item.keywords,
          badge: item.badge && badges[item.badge] > 0 ? { count: badges[item.badge], tone: item.badge === 'claims' ? 'danger' : 'accent' } : undefined,
        })),
    })).filter((group) => group.items.length > 0)
  }, [role, isSuperAdmin, badges])

  const active = activeItem(groups, pathname)
  const ActiveIcon = active?.icon

  const steps = []
  if (active) steps.push({ label: active.label, href: active.href, onOpen: () => navigate(active.href) })
  if (pathname.startsWith('/guruhlar/')) {
    for (const label of trail?.length ? trail : ['Guruh']) steps.push({ label })
  } else {
    const extra = detailCrumb(pathname)
    if (extra && extra !== active?.label) steps.push({ label: extra })
  }
  if (steps.length === 0) steps.push({ label: 'Coin System' })

  const signOut = () => {
    logout()
    navigate(ROUTES.LOGIN, { replace: true })
  }

  const roleLabel =
    role === ROLES.PLATFORM_ADMIN ? 'Platforma administratori' : role === ROLES.STUDENT ? "O'quvchi" : (ROLE_LABELS[tenantRole] ?? "O'qituvchi")

  const fullBleed = isFullBleed(pathname)
  const meta = PAGE_META[pathname]

  return (
    <AppShell
      brand={{ mark: <CoinMark />, name: 'Coin System', caption: centerName || undefined }}
      groups={groups}
      active={active}
      navigate={(href) => navigate(href)}
      theme={choice}
      onTheme={setTheme}
      languages={[]}
      language="uz"
      onLanguage={() => {}}
      user={{ name: fullName || '—', caption: roleLabel }}
      onSignOut={signOut}
      actions={[
        {
          id: 'theme',
          label: theme === 'dark' ? "Yorug' mavzuga o'tish" : "Qorong'i mavzuga o'tish",
          icon: theme === 'dark' ? Sun : Moon,
          run: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
          keywords: ['mavzu', 'theme'],
        },
        { id: 'sign-out', label: 'Chiqish', icon: LogOut, run: signOut, keywords: ['logout'] },
      ]}
      crumbs={<Crumbs icon={ActiveIcon ? <ActiveIcon /> : undefined} steps={steps} />}
      bar={role !== ROLES.PLATFORM_ADMIN ? <NotificationBell /> : undefined}
      words={WORDS}
    >
      <div className={cn(!fullBleed && 'w-full px-10 pt-8 pb-14 max-lg:px-6 max-md:px-4 max-md:pt-5 max-md:pb-24')}>
        <SilentBoundary>
          <LiveGameBanner />
        </SilentBoundary>
        <SilentBoundary>
          <TownDealBanner className="mb-4" />
        </SilentBoundary>
        <SilentBoundary>
          <LessonQuizBanner />
        </SilentBoundary>
        <PageTransition>
          {meta && (
            <div className="mb-6">
              <PageHeader title={meta.title} description={role === ROLES.STUDENT && meta.student ? meta.student : meta.text} />
            </div>
          )}
          <Outlet />
        </PageTransition>
      </div>
    </AppShell>
  )
}

/** The product's mark: a coin seen edge-on, drawn in the sidebar's ink square. */
function CoinMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v8" />
    </svg>
  )
}
