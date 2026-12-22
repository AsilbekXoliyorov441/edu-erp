import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, CalendarClock, CalendarDays, ChevronRight, Coins, Gift, PartyPopper, Play, UserCheck, Users } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { lessonSessionRepo } from '@/shared/lib/storage/lessonSessionRepo'
import { AnalyticsCharts } from '@/widgets/AnalyticsCharts/AnalyticsCharts'
import { MonthlyGoalOverview } from '@/widgets/MonthlyGoal/MonthlyGoalOverview'
import { Segmented } from '@/shared/kit/components/ui/Segmented'
import { useCurrentMonthGoal } from '@/entities/monthly-goal/model/store'
import { Table, THead, Th, TBody, Tr, Td } from '@/shared/ui/table'
import { cn } from '@/shared/lib/utils'
import { Bar, Kpi } from '@/shared/ui/metric'
import { attendanceTone } from '@/shared/ui/metric-tone'
import { useGroupStore } from '@/entities/group/model/store'
import { useStudentStore } from '@/entities/student/model/store'
import { useLessonStore } from '@/entities/lesson/model/store'
import { useCoinEntryStore } from '@/entities/coin-entry/model/store'
import { useAttendanceStore } from '@/entities/attendance/model/store'
import { useGiftOrders } from '@/entities/gift-order/model/store'
import { ORDER_STATUS } from '@/entities/gift-order/model/status'
import { useAuthStore } from '@/entities/session/model/store'
import { getAtRiskStudents, getGroupAttendanceOverview, getGroupStats } from '@/shared/lib/stats'
import { LESSON_WEEKDAYS, getDayKey, getGroupSchedule, getMonthKey, getPreviousMonthKey } from '@/shared/lib/stats/monthlyGoal'
import { OwedHomework } from './OwedHomework'
import { formatMonthKey, formatRelativeUz, formatUzDate } from '@/shared/lib/date'
import { ROUTES, STUDENT_STATUS } from '@/shared/config/constants'

const WEEKDAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba']
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
const fmt = (n) => Math.round(Number(n ?? 0)).toLocaleString('ru-RU')

/** Tashkent "now" as { weekday, hh:mm, date words }. */
function tashkentNow() {
  const d = new Date(Date.now() + 5 * 3600_000)
  const hh = String(d.getUTCHours()).padStart(2, '0')
  const mm = String(d.getUTCMinutes()).padStart(2, '0')
  return { weekday: d.getUTCDay(), time: `${hh}:${mm}`, words: `${d.getUTCDate()}-${MONTHS[d.getUTCMonth()]}, ${WEEKDAYS[d.getUTCDay()].toLowerCase()}` }
}

function greeting(time) {
  const h = Number(time.slice(0, 2))
  return h < 11 ? 'Xayrli tong' : h < 17 ? 'Xayrli kun' : 'Xayrli kech'
}

const LESSON_STATE = {
  done: { label: "O'tildi", cls: 'bg-ok-soft text-ok' },
  now: { label: 'Hozir', cls: 'bg-brand text-on-brand' },
  next: { label: 'Keyin', cls: 'bg-control text-muted' },
  missed: { label: 'Boshlanmadi', cls: 'bg-danger-soft text-danger' },
  open: { label: 'Ochiq', cls: 'bg-warn-soft text-warn' },
  coins: { label: 'Coin kutilmoqda', cls: 'bg-warn-soft text-warn' },
}

/** The one button each row offers, and where it leads (the group page acts on `?…`). */
const ROW_ACTION = {
  now: { label: 'Boshlash', query: '?boshlash=1', primary: true },
  next: { label: 'Boshlash', query: '?boshlash=1' },
  missed: { label: 'Boshlash', query: '?boshlash=1' },
  open: { label: 'Davom etish', query: '', primary: true },
  coins: { label: "Coin qo'yish", query: '?coin=1', primary: true },
}

/** A card with a title row: the one frame every block on this page shares. */
function Panel({ title, hint, action, children, className, label }) {
  return (
    <section aria-label={label ?? title} className={cn('flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-soft', className)}>
      <header className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-fg">{title}</h2>
          {hint && <p className="mt-0.5 text-xs text-faint">{hint}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

function MoreLink({ to, children }) {
  return (
    <Link to={to} className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-accent hover:underline">
      {children} <ChevronRight className="size-3.5" aria-hidden="true" />
    </Link>
  )
}

/** Today's lessons, in time order: what to open next is on top of the page. */
function todayRows(today, groups, lessons, students, coinEntries) {
  const todayKey = getDayKey()
  return groups
    .filter((g) => LESSON_WEEKDAYS[getGroupSchedule(g, lessons.filter((l) => l.groupId === g.id))]?.includes(today.weekday))
    .sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''))
    .map((g) => {
      const heldLesson = lessons.find((l) => l.groupId === g.id && getDayKey(l.date) === todayKey)
      const now = today.time
      const coinsPending = heldLesson && !coinEntries.some((e) => e.lessonId === heldLesson.id && e.category !== 'uy_vazifasi')
      const open = lessonSessionRepo.load(g.id)
      const state = open && !heldLesson ? 'open' : coinsPending ? 'coins' : heldLesson ? 'done' : g.startTime && g.endTime && now >= g.startTime && now < g.endTime ? 'now' : g.endTime && now >= g.endTime ? 'missed' : 'next'
      return { group: g, state, count: students.filter((s) => s.groupId === g.id && s.status === STUDENT_STATUS.ACTIVE).length }
    })
}

function TodayPanel({ rows }) {
  const navigate = useNavigate()
  const done = rows.filter((r) => r.state === 'done' || r.state === 'coins').length
  // The lesson to open now: the one running, else an open session, else the first still ahead.
  const focusId = (rows.find((r) => r.state === 'now') ?? rows.find((r) => r.state === 'open' || r.state === 'coins') ?? rows.find((r) => r.state === 'next'))?.group.id
  return (
    <Panel
      title="Bugungi darslar"
      hint={rows.length ? `${done} / ${rows.length} o'tildi` : 'Jadvalga ko‘ra bugun dars yo‘q'}
      action={<MoreLink to={ROUTES.GROUPS}>Guruhlar</MoreLink>}
    >
      {rows.length === 0 ? (
        <div className="flex grow flex-col items-center justify-center gap-2 px-5 pb-8 pt-4 text-center">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent"><CalendarClock className="size-5" aria-hidden="true" /></span>
          <p className="text-sm text-muted">Bugun bo'sh kun. Keyingi darslar jadval bo'yicha shu yerda chiqadi.</p>
        </div>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {rows.map(({ group, state, count }) => (
            <li key={group.id} className={cn('flex items-center gap-2 pr-3', group.id === focusId && 'bg-accent-soft/60')}>
              <button
                type="button"
                onClick={() => navigate(ROUTES.groupDetail(group.id))}
                className="group flex min-w-0 grow items-center gap-4 py-3 pl-5 text-left transition-colors hover:bg-raised"
              >
                <span className="num w-[104px] shrink-0 text-sm">
                  <span className={cn('font-semibold', state === 'done' ? 'text-faint' : 'text-fg')}>{group.startTime ?? '—'}</span>
                  <span className="text-faint">{group.endTime ? ` – ${group.endTime}` : ''}</span>
                </span>
                <span className={cn('min-w-0 grow truncate text-sm font-semibold', state === 'done' ? 'text-muted' : 'text-fg')}>{group.name}</span>
                <span className="num hidden shrink-0 items-center gap-1 text-xs text-faint sm:flex"><Users className="size-3.5" aria-hidden="true" /> {count}</span>
                <span className={cn('w-[92px] shrink-0 rounded-full py-1 text-center text-xs font-semibold', LESSON_STATE[state].cls)}>{LESSON_STATE[state].label}</span>
                {!ROW_ACTION[state] && <ChevronRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden="true" />}
              </button>
              {ROW_ACTION[state] && (
                <Button
                  size="sm"
                  variant={group.id === focusId ? 'default' : 'secondary'}
                  onClick={() => navigate(ROUTES.groupDetail(group.id) + ROW_ACTION[state].query)}
                  className="w-[118px] shrink-0"
                >
                  {state === 'open' || state === 'coins' ? null : <Play className="size-3.5" aria-hidden="true" />}
                  {ROW_ACTION[state].label}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/** Everything that waits for the teacher, in one place, one tab per kind: low attendance,
 * coins about to burn, gifts to confirm. The tab with work in it opens first. */
function AttentionPanel({ atRisk, goalRisk, pending }) {
  const tabs = [
    { value: 'attendance', label: 'Davomat', count: atRisk.length },
    { value: 'goal', label: 'Maqsad', count: goalRisk.length },
    { value: 'orders', label: 'Buyurtma', count: pending.length },
  ]
  const [tab, setTab] = useState(() => tabs.find((t) => t.count > 0)?.value ?? 'attendance')
  const total = atRisk.length + goalRisk.length + pending.length

  const row = (key, to, title, sub, right) => (
    <li key={key}>
      <Link to={to} className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-raised">
        <span className="min-w-0 grow">
          <span className="block truncate text-sm font-medium text-fg">{title}</span>
          <span className="block truncate text-xs text-faint">{sub}</span>
        </span>
        {right}
      </Link>
    </li>
  )

  const list = {
    attendance: atRisk.map((s) =>
      row(s.studentId, ROUTES.studentProfile(s.studentId), s.fullName, s.groupName, (
        <>
          <Bar value={s.attendanceRate} tone="danger" className="w-14 shrink-0" />
          <span className="num w-10 shrink-0 text-right text-sm font-semibold text-danger">{Math.round(s.attendanceRate)}%</span>
        </>
      )),
    ),
    goal: goalRisk.map(({ student, group, progress: p }) =>
      row(student.id, ROUTES.studentProfile(student.id), student.fullName, `${group?.name ?? '—'} · yana ${p.coinsToHalf ?? p.coinsToGoal} coin`, (
        <span className="num shrink-0 rounded-md bg-warn-soft px-1.5 py-0.5 text-xs font-semibold text-warn">{Math.round(p.percent)}%</span>
      )),
    ),
    orders: pending.map((o) =>
      row(o.id, ROUTES.ORDERS, o.giftName, `${o.studentName} · ${formatRelativeUz(o.createdAt)}`, (
        <span className="num shrink-0 text-sm font-semibold text-coin">{fmt(o.giftPrice)}</span>
      )),
    ),
  }
  const empty = {
    attendance: 'Hamma 70% dan yuqori qatnashyapti.',
    goal: "Oylik maqsadda xavf ostidagi o'quvchi yo'q.",
    orders: 'Tasdiqlanmagan buyurtma yo‘q.',
  }

  return (
    <Panel title="E'tibor kerak" hint={total ? `${total} ta narsa sizni kutyapti` : 'Hammasi joyida'} label="E'tibor talab qiladi">
      <div className="px-5 pb-3">
        <Segmented label="Turi" size="sm" value={tab} onChange={setTab} options={tabs} className="w-full [&>button]:grow" />
      </div>
      {list[tab].length === 0 ? (
        <p className="mx-5 mb-5 flex items-center gap-2 rounded-xl bg-ok-soft px-3 py-2.5 text-sm font-medium text-ok">
          <PartyPopper className="size-4 shrink-0" aria-hidden="true" /> {empty[tab]}
        </p>
      ) : (
        <ul className="scrollbar-thin max-h-[300px] divide-y divide-line overflow-y-auto border-t border-line">{list[tab]}</ul>
      )}
      {tab === 'orders' && pending.length > 0 && (
        <div className="border-t border-line px-5 py-2.5"><MoreLink to={ROUTES.ORDERS}>Barcha buyurtmalar</MoreLink></div>
      )}
    </Panel>
  )
}

/** The teacher's overview, read top to bottom in the order of the day:
 * who I am and what today holds → the month in five figures → today's lessons and what waits for me
 * → every group's health → the monthly goal in full → trends. */
export function DashboardPage() {
  const navigate = useNavigate()
  const groups = useGroupStore((s) => s.items)
  const students = useStudentStore((s) => s.items)
  const lessons = useLessonStore((s) => s.items)
  const coinEntries = useCoinEntryStore((s) => s.items)
  const attendance = useAttendanceStore((s) => s.items)
  const { items: orders } = useGiftOrders()
  const centerName = useAuthStore((s) => s.centerName)
  const fullName = useAuthStore((s) => s.fullName)
  const { progress } = useCurrentMonthGoal()
  const today = tashkentNow()

  const m = useMemo(() => {
    const month = getMonthKey()
    const prev = getPreviousMonthKey(month)
    const inMonth = (key) => new Set(lessons.filter((l) => getMonthKey(l.date) === key).map((l) => l.id))
    const thisIds = inMonth(month)
    const prevIds = inMonth(prev)
    const sum = (ids) => coinEntries.filter((e) => ids.has(e.lessonId)).reduce((s, e) => s + e.value, 0)
    const coinsNow = sum(thisIds)
    const coinsPrev = sum(prevIds)
    const att = attendance.filter((a) => thisIds.has(a.lessonId))
    const attended = att.filter((a) => a.status === 'present' || a.status === 'late').length
    const active = students.filter((s) => s.status === STUDENT_STATUS.ACTIVE)
    return {
      month,
      lessonsThisMonth: thisIds.size,
      coinsNow,
      coinsDelta: coinsPrev ? Math.round(((coinsNow - coinsPrev) / coinsPrev) * 100) : null,
      attendanceRate: att.length ? Math.round((attended / att.length) * 100) : null,
      absences: att.filter((a) => a.status === 'absent').length,
      active: active.length,
      perGroup: groups.length ? Math.round(active.length / groups.length) : 0,
      toDeliver: orders.filter((o) => o.status === ORDER_STATUS.ORDERED).length,
      totalCoins: coinEntries.reduce((s, e) => s + e.value, 0),
    }
  }, [lessons, coinEntries, attendance, students, groups, orders])

  const pending = useMemo(() => orders.filter((o) => o.status === ORDER_STATUS.PENDING), [orders])
  const atRisk = useMemo(() => getAtRiskStudents({ students, groups, attendance }), [students, groups, attendance])
  const goalRisk = useMemo(() => {
    const byId = new Map(groups.map((g) => [g.id, g]))
    return students
      .filter((s) => s.status === STUDENT_STATUS.ACTIVE)
      .map((s) => ({ student: s, group: byId.get(s.groupId), progress: progress?.get(s.id) }))
      .filter((r) => r.progress && r.progress.possible > 0 && !r.progress.reached && !r.progress.halfReached)
      .sort((a, b) => a.progress.percent - b.progress.percent)
  }, [students, groups, progress])
  const rows = todayRows(today, groups, lessons, students, coinEntries)
  const groupRows = useMemo(
    () =>
      groups
        .map((g) => ({
          g,
          st: getGroupStats(g, students, lessons, coinEntries),
          rate: getGroupAttendanceOverview(lessons.filter((l) => l.groupId === g.id), attendance).attendanceRate,
        }))
        .sort((a, b) => (a.rate ?? 101) - (b.rate ?? 101)),
    [groups, students, lessons, coinEntries, attendance],
  )
  const first = (fullName ?? '').trim().split(/\s+/)[0]
  const left = rows.filter((r) => r.state === 'next' || r.state === 'now').length

  return (
    <div className="flex flex-col gap-6">
      <header className="mb-1 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-[30px] leading-[1.15] font-[750] tracking-[-0.03em] text-fg max-md:text-[24px]">
            {greeting(today.time)}{first ? <>, <span className="text-brand">{first}</span></> : ''}
          </h1>
          <p className="mt-1.5 text-[16px] font-medium text-[#1e293b] dark:text-muted">
          {rows.length === 0 ? 'Bugun dars yo‘q' : left ? <>Bugun yana <b className="text-fg">{left} ta dars</b> bor</> : 'Bugungi darslar tugadi'}
          {pending.length > 0 && <> · <Link to={ROUTES.ORDERS} className="font-semibold text-accent hover:underline">{pending.length} ta yangi buyurtma</Link></>}
          </p>
        </div>
        <span className="inline-flex h-9 shrink-0 items-center gap-2 rounded-[10px] border border-line bg-surface px-3.5 text-[14.5px] font-[560] text-[#344054] shadow-[0_1px_2px_rgb(15_23_42/.05)] max-md:hidden dark:text-muted">
          <CalendarDays className="size-4 text-faint" aria-hidden="true" />
          <span className="num">{today.words} · {today.time}{centerName ? ` · ${centerName}` : ''}</span>
        </span>
      </header>

      <OwedHomework />

      <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <TodayPanel rows={rows} />
        <AttentionPanel atRisk={atRisk} goalRisk={goalRisk} pending={pending} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi icon={Users} tone="brand" label="Faol o'quvchilar" value={fmt(m.active)} note={`${groups.length} guruh · o'rtacha ${m.perGroup} tadan`} />
        <Kpi
          icon={UserCheck}
          tone="ok"
          label={`Davomat · ${formatMonthKey(m.month)}`}
          value={m.attendanceRate ?? '—'}
          unit={m.attendanceRate != null ? '%' : undefined}
          bar={m.attendanceRate}
          barTone={attendanceTone(m.attendanceRate)}
          note={`${m.absences} ta qoldirilgan dars`}
        />
        <Kpi icon={Coins} tone="coin" label="Berilgan coin · shu oy" value={fmt(m.coinsNow)} delta={m.coinsDelta} note={m.coinsDelta != null ? "o'tgan oyga nisbatan" : `Jami: ${fmt(m.totalCoins)}`} />
        <Kpi icon={BookOpen} tone="info" label="Darslar · shu oy" value={fmt(m.lessonsThisMonth)} note={`Jami berilgan: ${fmt(m.totalCoins)} coin`} />
        <Kpi
          icon={Gift}
          tone="pink"
          label="Yangi buyurtmalar"
          value={fmt(pending.length)}
          note={m.toDeliver ? `${m.toDeliver} ta topshirilishi kerak` : 'Topshiriladigani yo‘q'}
          to={ROUTES.ORDERS}
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-[-0.01em] text-fg">Guruhlar holati</h2>
            <p className="text-sm text-faint">Butun davr bo'yicha. Davomati past guruhlar tepada.</p>
          </div>
          <Link to={ROUTES.GROUPS} className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1.5 text-sm font-semibold text-accent transition-colors hover:bg-accent hover:text-on-accent">
            Guruhlar sahifasi <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <Table label="Guruhlar holati">
          <THead>
            <Th>Guruh</Th>
            <Th align="end" width="w-24">O'quvchi</Th>
            <Th width="w-56" className="max-md:hidden">Davomat</Th>
            <Th align="end" width="w-28">O'rtacha coin</Th>
            <Th width="w-32" className="max-sm:hidden">Oxirgi dars</Th>
            <Th width="w-10"><span className="sr-only">Ochish</span></Th>
          </THead>
          <TBody>
            {groupRows.map(({ g, st, rate }) => {
              return (
                <Tr key={g.id} onOpen={() => navigate(ROUTES.groupDetail(g.id))}>
                  <Td>
                    <Link to={ROUTES.groupDetail(g.id)} className="font-medium text-fg hover:underline">{g.name}</Link>
                    <span className="block text-xs text-faint">{st.lessonCount} dars o'tilgan</span>
                  </Td>
                  <Td align="end">{st.studentCount}</Td>
                  <Td className="max-md:hidden">
                    {rate == null ? (
                      <span className="text-faint">—</span>
                    ) : (
                      <span className="flex items-center gap-2.5">
                        <Bar value={rate} tone={attendanceTone(rate)} />
                        <span className="num w-10 shrink-0 text-right text-sm">{Math.round(rate)}%</span>
                      </span>
                    )}
                  </Td>
                  <Td align="end">{st.avgCoins}</Td>
                  <Td className="num text-muted max-sm:hidden">{st.lastLessonDate ? formatUzDate(st.lastLessonDate) : '—'}</Td>
                  <Td><ChevronRight className="size-4 text-faint" aria-hidden="true" /></Td>
                </Tr>
              )
            })}
          </TBody>
        </Table>
      </div>


      <MonthlyGoalOverview />

      <section aria-label="Tahlil" className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-[-0.01em] text-fg">Tahlil</h2>
          <p className="text-sm text-faint">Coinlar dinamikasi, top o'quvchilar va guruhlar taqqoslanishi — filtr faqat shu bo'limga ta'sir qiladi.</p>
        </div>
        <AnalyticsCharts />
      </section>
    </div>
  )
}
