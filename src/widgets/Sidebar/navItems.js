import { BookOpenCheck, LayoutDashboard, Users, Store, ShoppingBag, Trophy, Settings2, Wallet, ShieldCheck, ListChecks, Building2, Gamepad2, ShieldPlus, Crown } from 'lucide-react'
import { ROLES, ROUTES } from '@/shared/config/constants'

/** Sidebar sections, in order. An entry names its section by `group`. */
export const NAV_GROUPS = [
  { id: 'work', label: 'Ish' },
  { id: 'rewards', label: "Rag'bat" },
  { id: 'admin', label: 'Boshqaruv' },
]

/** The app's map: the sidebar and the Ctrl K palette both read it. `badge` names a counter
 * from useNavBadges; `keywords` are other words the palette finds the entry by. */
export const NAV_ITEMS = [
  { to: ROUTES.PLATFORM_ADMIN, label: 'Markazlar', icon: Building2, roles: [ROLES.PLATFORM_ADMIN], group: 'work' },
  { to: ROUTES.DASHBOARD, label: 'Bosh sahifa', icon: LayoutDashboard, roles: [ROLES.TEACHER], group: 'work' },
  { to: ROUTES.GROUPS, label: 'Guruhlar', icon: Users, roles: [ROLES.TEACHER], group: 'work', keywords: ['dars', 'davomat', 'baholash'] },
  { to: ROUTES.HOMEWORK, label: 'Uy vazifalari', icon: BookOpenCheck, roles: [ROLES.STUDENT, ROLES.TEACHER], keywords: ['vazifa banki', 'homework'], group: 'work', badge: 'homework' },
  { to: ROUTES.TESTS, label: 'Testlar', icon: ListChecks, roles: [ROLES.TEACHER, ROLES.STUDENT], group: 'work' },
  { to: ROUTES.GAMES, label: "O'yinlar", icon: Gamepad2, roles: [ROLES.TEACHER, ROLES.STUDENT], group: 'work', keywords: ['jonli', 'reyting'] },
  { to: ROUTES.CHESS, label: 'Shaxmat', icon: Crown, roles: [ROLES.TEACHER, ROLES.STUDENT], group: 'work', keywords: ['chess', 'shahmat'] },
  { to: ROUTES.COIN_MARKET, label: 'Coin Market', icon: Store, roles: [ROLES.TEACHER, ROLES.STUDENT], group: 'rewards', keywords: ['sovg‘a', 'do‘kon'] },
  { to: ROUTES.ORDERS, label: 'Buyurtmalar', icon: ShoppingBag, roles: [ROLES.TEACHER, ROLES.STUDENT], group: 'rewards', badge: 'orders' },
  { to: ROUTES.LEADERBOARD, label: 'Reyting', icon: Trophy, roles: [ROLES.TEACHER, ROLES.STUDENT], group: 'rewards' },
  { to: ROUTES.TEACHERS_DASHBOARD, label: 'Ustozlar hisoboti', icon: Wallet, roles: [ROLES.TEACHER], group: 'admin', keywords: ['teachers dashboard', 'oylik'] },
  { to: ROUTES.INSURANCE, label: "Sug'urta da'volari", icon: ShieldPlus, roles: [ROLES.TEACHER], superAdminOnly: true, group: 'admin', badge: 'claims' },
  { to: ROUTES.TEACHERS_MANAGEMENT, label: 'Ustozlar', icon: ShieldCheck, roles: [ROLES.TEACHER], superAdminOnly: true, group: 'admin' },
  { to: ROUTES.SETTINGS, label: 'Sozlamalar', icon: Settings2, roles: [ROLES.TEACHER], group: 'admin' },
]
