import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, CalendarClock, Coins, Search, UserCheck, Users, Users2 } from 'lucide-react'
import { Segmented } from '@/shared/kit/components/ui/Segmented'
import { LESSON_WEEKDAYS, getDayKey, getGroupSchedule, getMonthKey, getPreviousMonthKey } from '@/shared/lib/stats/monthlyGoal'
import { cn } from '@/shared/lib/utils'
import { EmptyState } from '@/shared/ui/empty-state'
import { Badge } from '@/shared/ui/badge'
import { PageHeader, Toolbar } from '@/shared/ui/page'
import { Table, THead, Th, TBody, Tr, Td, SkeletonRows } from '@/shared/ui/table'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { CreateGroupDialog } from '@/features/create-group/ui/CreateGroupDialog'
import { EditGroupDialog } from '@/features/edit-group/ui/EditGroupDialog'
import { DeleteGroupDialog } from '@/features/remove-group/ui/DeleteGroupDialog'
import { useGroupStore } from '@/entities/group/model/store'
import { formatGroupSchedule } from '@/entities/group/model/options'
import { useStudentStore } from '@/entities/student/model/store'
import { useLessonStore } from '@/entities/lesson/model/store'
import { useCoinEntryStore } from '@/entities/coin-entry/model/store'
import { useTeacherStore } from '@/entities/teacher/model/store'
import { useAuthStore } from '@/entities/session/model/store'
import { getGroupAttendanceOverview, getGroupStats } from '@/shared/lib/stats'
import { useAttendanceStore } from '@/entities/attendance/model/store'
import { Bar, Kpi } from '@/shared/ui/metric'
import { attendanceTone } from '@/shared/ui/metric-tone'
import { formatUzDate } from '@/shared/lib/date'
import { ROUTES } from '@/shared/config/constants'

const ALL_TEACHERS = 'all'
const LOW = 70
const fmt = (n) => Math.round(Number(n ?? 0)).toLocaleString('ru-RU')
const SORTS = {
  name: { label: 'Nomi bo‘yicha', fn: (a, b) => a.group.name.localeCompare(b.group.name) },
  time: { label: 'Dars vaqti', fn: (a, b) => (a.group.startTime ?? '99').localeCompare(b.group.startTime ?? '99') },
  attLow: { label: 'Davomat: pastdan', fn: (a, b) => (a.monthRate ?? a.rate ?? 101) - (b.monthRate ?? b.rate ?? 101) },
  coins: { label: 'Coin: ko‘pdan', fn: (a, b) => b.monthCoins - a.monthCoins },
  students: { label: "O'quvchi: ko‘pdan", fn: (a, b) => b.stats.studentCount - a.stats.studentCount },
}

function todayWeekday() {
  return new Date(Date.now() + 5 * 3600_000).getUTCDay()
}

/** A ranked list of bars, one per group: the analytics block. Clicking a row opens that group. */
function RankPanel({ title, hint, items, unit, tone, empty }) {
  const navigate = useNavigate()
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <section aria-label={title} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
      <header className="px-5 pt-4 pb-3">
        <h2 className="text-base font-semibold text-fg">{title}</h2>
        <p className="mt-0.5 text-xs text-faint">{hint}</p>
      </header>
      {items.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="scrollbar-thin max-h-[264px] overflow-y-auto px-2 pb-3">
          {items.map((i) => (
            <li key={i.id}>
              <button type="button" onClick={() => navigate(ROUTES.groupDetail(i.id))} className="grid w-full grid-cols-[minmax(0,140px)_1fr_auto] items-center gap-3 rounded-lg px-3 py-1.5 text-left transition-colors hover:bg-raised">
                <span className="truncate text-sm font-medium text-fg">{i.label}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-control" aria-hidden="true">
                  <span className={cn('block h-full rounded-full', typeof tone === 'function' ? tone(i.value) : tone)} style={{ width: `${unit === '%' ? i.value : (i.value / max) * 100}%` }} />
                </span>
                <span className="num w-14 text-right text-sm font-semibold text-fg">{fmt(i.value)}{unit === '%' ? '%' : ''}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Every group as one row: when it meets, how many study in it, how they earn, the last lesson.
 * A row opens the group (attendance and grading live there). */
export function GroupsPage() {
  const navigate = useNavigate()
  const isSuperAdmin = useAuthStore((s) => s.isSuperAdmin)
  const allGroups = useGroupStore((s) => s.items)
  const loaded = useGroupStore((s) => s.loaded)
  const students = useStudentStore((s) => s.items)
  const lessons = useLessonStore((s) => s.items)
  const coinEntries = useCoinEntryStore((s) => s.items)
  const teachers = useTeacherStore((s) => s.items)
  const attendance = useAttendanceStore((s) => s.items)

  const [teacherFilter, setTeacherFilter] = useState(ALL_TEACHERS)
  const [query, setQuery] = useState('')
  const teacherById = new Map(teachers.map((t) => [t.id, t]))

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    return allGroups
      .filter((g) => !(isSuperAdmin && teacherFilter !== ALL_TEACHERS) || g.teacherId === teacherFilter)
      .filter((g) => !q || g.name.toLowerCase().includes(q))
  }, [allGroups, isSuperAdmin, teacherFilter, query])

  const showTeacher = isSuperAdmin && teachers.length > 0

  const [view, setView] = useState('all')
  const [sort, setSort] = useState('name')

  const month = getMonthKey()
  const prevMonth = getPreviousMonthKey(month)
  const weekday = todayWeekday()
  const todayKey = getDayKey()

  const allRows = useMemo(() => {
    return groups.map((group) => {
      const groupLessons = lessons.filter((l) => l.groupId === group.id)
      const monthIds = new Set(groupLessons.filter((l) => getMonthKey(l.date) === month).map((l) => l.id))
      const monthAtt = attendance.filter((a) => monthIds.has(a.lessonId))
      const present = monthAtt.filter((a) => a.status === 'present' || a.status === 'late').length
      const days = LESSON_WEEKDAYS[getGroupSchedule(group, groupLessons)]
      return {
        group,
        stats: getGroupStats(group, students, lessons, coinEntries),
        rate: getGroupAttendanceOverview(groupLessons, attendance).attendanceRate,
        monthRate: monthAtt.length ? Math.round((present / monthAtt.length) * 100) : null,
        monthLessons: monthIds.size,
        monthCoins: coinEntries.filter((e) => monthIds.has(e.lessonId)).reduce((s, e) => s + e.value, 0),
        today: !!days?.includes(weekday),
        heldToday: groupLessons.some((l) => getDayKey(l.date) === todayKey),
      }
    })
  }, [groups, lessons, attendance, students, coinEntries, month, weekday, todayKey])

  const rateOf = (r) => r.monthRate ?? r.rate
  const VIEWS = {
    all: { label: 'Hammasi', test: () => true },
    today: { label: 'Bugun darsi bor', test: (r) => r.today },
    low: { label: `Davomat < ${LOW}%`, test: (r) => rateOf(r) != null && rateOf(r) < LOW },
    unscheduled: { label: 'Jadvalsiz', test: (r) => !formatGroupSchedule(r.group) },
  }
  const rows = allRows.filter(VIEWS[view].test).sort(SORTS[sort].fn)

  const totalStudents = allRows.reduce((s, r) => s + r.stats.studentCount, 0)
  const monthAttRows = allRows.filter((r) => r.monthRate != null)
  const avgRate = monthAttRows.length ? Math.round(monthAttRows.reduce((s, r) => s + r.monthRate, 0) / monthAttRows.length) : null
  const monthCoins = allRows.reduce((s, r) => s + r.monthCoins, 0)
  const prevIds = new Set(lessons.filter((l) => getMonthKey(l.date) === prevMonth && groups.some((g) => g.id === l.groupId)).map((l) => l.id))
  const prevCoins = coinEntries.filter((e) => prevIds.has(e.lessonId)).reduce((s, e) => s + e.value, 0)
  const coinsDelta = prevCoins ? Math.round(((monthCoins - prevCoins) / prevCoins) * 100) : null
  const monthLessons = allRows.reduce((s, r) => s + r.monthLessons, 0)
  const todayCount = allRows.filter((r) => r.today).length
  const lowCount = allRows.filter(VIEWS.low.test).length
  const unscheduled = allRows.filter(VIEWS.unscheduled.test).length
  const biggest = [...allRows].sort((a, b) => b.stats.studentCount - a.stats.studentCount)[0]

  const attItems = allRows.filter((r) => rateOf(r) != null).map((r) => ({ id: r.group.id, label: r.group.name, value: rateOf(r) })).sort((a, b) => a.value - b.value)
  const coinItems = allRows.filter((r) => r.monthCoins > 0).map((r) => ({ id: r.group.id, label: r.group.name, value: r.monthCoins })).sort((a, b) => b.value - a.value)

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Guruhlar"
        description="Guruhni oching: dars boshlash, davomat va coin berish shu yerda."
        actions={<CreateGroupDialog />}
      />

      {!loaded ? (
        <Table label="Guruhlar">
          <THead>
            <Th>Guruh</Th>
            <Th>Dars vaqti</Th>
            <Th align="end">O'quvchilar</Th>
          </THead>
          <TBody>
            <SkeletonRows rows={5} columns={3} />
          </TBody>
        </Table>
      ) : allGroups.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState
            icon={Users2}
            title="Hali guruh yo'q"
            description="Birinchi guruhni yarating, keyin unga o'quvchilarni qo'shing."
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <Kpi icon={Users2} tone="brand" label="Guruhlar" value={groups.length} note={unscheduled ? `${unscheduled} tasi jadvalsiz` : 'Hammasida jadval bor'} />
            <Kpi icon={Users} tone="info" label="O'quvchilar" value={fmt(totalStudents)} note={biggest ? `Eng kattasi: ${biggest.group.name} (${biggest.stats.studentCount})` : undefined} />
            <Kpi icon={UserCheck} tone="ok" label="Davomat · shu oy" value={avgRate ?? '—'} unit={avgRate != null ? '%' : undefined} bar={avgRate} barTone={attendanceTone(avgRate)} note={lowCount ? `${lowCount} ta guruh ${LOW}% dan past` : 'Hamma guruh yaxshi'} />
            <Kpi icon={Coins} tone="coin" label="Coin · shu oy" value={fmt(monthCoins)} delta={coinsDelta} note={coinsDelta != null ? "o'tgan oyga nisbatan" : 'barcha guruhlarda'} />
            <Kpi icon={BookOpen} tone="pink" label="Darslar · shu oy" value={monthLessons} note={`Bugun ${todayCount} ta guruhda dars`} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <RankPanel title="Davomat reytingi" hint="Shu oy, eng pastidan boshlab. Guruhni bosing — ochiladi." items={attItems} unit="%" tone={(v) => (v < LOW ? 'bg-danger' : v < 85 ? 'bg-warn' : 'bg-ok')} empty="Shu oy hali davomat belgilanmagan." />
            <RankPanel title="Berilgan coinlar" hint="Shu oy, eng ko‘pidan boshlab." items={coinItems} tone="bg-chart-2" empty="Shu oy hali coin berilmagan." />
          </div>

          <Toolbar
            start={
              <Segmented
                label="Ko'rinish"
                value={view}
                onChange={setView}
                options={[
                  { value: 'all', label: VIEWS.all.label, count: allRows.length },
                  { value: 'today', label: VIEWS.today.label, count: todayCount },
                  { value: 'low', label: VIEWS.low.label, count: lowCount },
                  { value: 'unscheduled', label: VIEWS.unscheduled.label, count: unscheduled },
                ]}
              />
            }
            end={
              <>
                {showTeacher && (
                  <Select value={teacherFilter} onValueChange={setTeacherFilter}>
                    <SelectTrigger className="w-48" aria-label="Ustoz">
                      <SelectValue placeholder="Barcha ustozlar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL_TEACHERS}>Barcha ustozlar</SelectItem>
                      {teachers.map((teacher) => (
                        <SelectItem key={teacher.id} value={teacher.id}>
                          {teacher.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <Select value={sort} onValueChange={setSort}>
                  <SelectTrigger className="w-44" aria-label="Saralash">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(SORTS).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <label className="relative block w-56 max-sm:w-full">
                  <span className="sr-only">Guruhni qidirish</span>
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-[15px] -translate-y-1/2 text-faint" aria-hidden="true" />
                  <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Guruh nomi" className="pl-8" />
                </label>
              </>
            }
          />

          <Table label="Guruhlar">
            <THead>
              <Th>Guruh</Th>
              <Th className="max-md:hidden">Dars vaqti</Th>
              {showTeacher && <Th className="max-lg:hidden">Ustoz</Th>}
              <Th align="end" width="w-28">O'quvchilar</Th>
              <Th width="w-48" className="max-lg:hidden">Davomat · shu oy</Th>
              <Th align="end" width="w-32" className="max-sm:hidden">Coin · shu oy</Th>
              <Th width="w-36" className="max-sm:hidden">Oxirgi dars</Th>
              <Th width="w-24"><span className="sr-only">Amallar</span></Th>
            </THead>
            <TBody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-sm text-muted">
                    Bu filtr bo'yicha guruh topilmadi.
                  </td>
                </tr>
              )}
              {rows.map(({ group, stats, rate, monthRate, monthCoins, today, heldToday }) => {
                const shown = monthRate ?? rate
                const schedule = formatGroupSchedule(group)
                const teacher = teacherById.get(group.teacherId)
                return (
                  <Tr key={group.id} onOpen={() => navigate(ROUTES.groupDetail(group.id))}>
                    <Td>
                      <Link to={ROUTES.groupDetail(group.id)} className="font-medium text-fg hover:underline">
                        {group.name}
                      </Link>
                      <span className="mt-0.5 flex items-center gap-2 text-xs text-faint">
                        {stats.lessonCount} dars o'tilgan
                        {today && (
                          <span className={cn('inline-flex items-center gap-1 rounded-md px-1.5 py-px font-semibold', heldToday ? 'bg-ok-soft text-ok' : 'bg-accent-soft text-accent')}>
                            <CalendarClock className="size-3" aria-hidden="true" /> {heldToday ? "Bugun o'tildi" : `Bugun ${group.startTime ?? ''}`}
                          </span>
                        )}
                      </span>
                    </Td>
                    <Td className="max-md:hidden">
                      {schedule ? <span className="text-muted">{schedule}</span> : <Badge variant="warning">Kunlar belgilanmagan</Badge>}
                    </Td>
                    {showTeacher && <Td className="text-muted max-lg:hidden">{teacher?.fullName ?? '—'}</Td>}
                    <Td align="end">{stats.studentCount}</Td>
                    <Td className="max-lg:hidden">
                      {shown == null ? (
                        <span className="text-faint">—</span>
                      ) : (
                        <span className="flex items-center gap-2.5" title={monthRate == null ? 'Shu oy davomat yo‘q, butun davr ko‘rsatilgan' : undefined}>
                          <Bar value={shown} tone={attendanceTone(shown)} />
                          <span className={cn('num w-10 shrink-0 text-right', monthRate == null && 'text-faint')}>{Math.round(shown)}%</span>
                        </span>
                      )}
                    </Td>
                    <Td align="end" className="num max-sm:hidden">{fmt(monthCoins)}</Td>
                    <Td className="num text-muted max-sm:hidden">{stats.lastLessonDate ? formatUzDate(stats.lastLessonDate) : '—'}</Td>
                    <Td>
                      <div className="flex items-center justify-end gap-0.5">
                        <EditGroupDialog group={group} />
                        <DeleteGroupDialog group={group} />
                      </div>
                    </Td>
                  </Tr>
                )
              })}
            </TBody>
          </Table>
        </>
      )}
    </div>
  )
}
