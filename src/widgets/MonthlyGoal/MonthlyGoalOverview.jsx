import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Target } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { EmptyState } from '@/shared/ui/empty-state'
import { GoalZoneTrack } from '@/shared/ui/goal-progress'
import { Badge } from '@/shared/ui/badge'
import { Segmented } from '@/shared/kit/components/ui/Segmented'
import { StudentAvatar } from '@/entities/student/ui/StudentAvatar'
import { useGroupStore } from '@/entities/group/model/store'
import { useStudentStore } from '@/entities/student/model/store'
import { useCurrentMonthGoal } from '@/entities/monthly-goal/model/store'
import { MONTHLY_GOAL, ROUTES, STUDENT_STATUS } from '@/shared/config/constants'
import { getDaysLeftInMonth } from '@/shared/lib/stats/monthlyGoal'
import { formatMonthKey } from '@/widgets/MonthlyGoal/goalMessages'

/** Where a student stands this month. A word and its tone, never colour alone. */
const TIERS = {
  risk: { label: `${MONTHLY_GOAL.HALF_PERCENT}% dan kam`, hint: 'kuyadi', tone: 'destructive' },
  half: { label: `${MONTHLY_GOAL.HALF_PERCENT}–${MONTHLY_GOAL.PERCENT}%`, hint: 'yarmi saqlanadi', tone: 'warning' },
  ok: { label: `${MONTHLY_GOAL.PERCENT}% va ko'p`, hint: 'hammasi saqlanadi', tone: 'success' },
}

const tierOf = (p) => (p.reached ? 'ok' : p.halfReached ? 'half' : 'risk')

function rowHint(p) {
  if (p.reached) return 'Maqsadga yetdi'
  if (p.goalUnreachable) {
    if (p.halfReached) return 'Yarmi saqlanadi'
    if (p.halfUnreachable) return `${MONTHLY_GOAL.HALF_PERCENT}% ga ham yeta olmaydi`
    return `Yarmi uchun yana ${p.coinsToHalf} coin`
  }
  return `Yana ${p.coinsToGoal} coin • ${p.remainingLessons} ta dars qoldi`
}

/** Teacher/admin view: every active student's progress toward this month's goal, lowest
 * first, so the ones whose coins are about to burn are at the top. */
export function MonthlyGoalOverview() {
  const groups = useGroupStore((s) => s.items)
  const students = useStudentStore((s) => s.items)
  const { monthKey, active, progress } = useCurrentMonthGoal()
  const [groupId, setGroupId] = useState('all')
  const [filter, setFilter] = useState('all')

  const rows = useMemo(() => {
    const groupById = new Map(groups.map((g) => [g.id, g]))
    return students
      .filter((s) => s.status === STUDENT_STATUS.ACTIVE)
      .filter((s) => groupId === 'all' || s.groupId === groupId)
      .map((s) => ({ student: s, group: groupById.get(s.groupId), progress: progress.get(s.id) }))
      .filter((r) => r.progress && r.progress.possible > 0)
      .sort(
        (a, b) =>
          Number(b.progress.goalUnreachable) - Number(a.progress.goalUnreachable) ||
          a.progress.pacePercent - b.progress.pacePercent,
      )
  }, [students, groups, groupId, progress])

  if (!active) return null

  const counts = { ok: 0, half: 0, risk: 0 }
  rows.forEach((r) => (counts[tierOf(r.progress)] += 1))
  const visible = rows.filter((r) => filter === 'all' || tierOf(r.progress) === filter)

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            Oylik maqsad — {formatMonthKey(monthKey)}
          </CardTitle>
          <CardDescription>
            {getDaysLeftInMonth()} kun qoldi • oy keyingi oyning {MONTHLY_GOAL.CLOSE_GRACE_DAYS + 1}-sanasida yopiladi
          </CardDescription>
        </div>
        <Select value={groupId} onValueChange={setGroupId}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Guruh" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Barcha guruhlar</SelectItem>
            {groups.map((g) => (
              <SelectItem key={g.id} value={g.id}>
                {g.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        <Segmented
          label="Holat bo'yicha"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'Hammasi', count: rows.length },
            { value: 'risk', label: `Kuyadi · ${TIERS.risk.label}`, count: counts.risk },
            { value: 'half', label: `Yarmi · ${TIERS.half.label}`, count: counts.half },
            { value: 'ok', label: `Saqlanadi · ${TIERS.ok.label}`, count: counts.ok },
          ]}
        />

        {visible.length === 0 ? (
          <EmptyState
            icon={Target}
            title="Ro'yxat bo'sh"
            description={rows.length === 0 ? "Bu oy hali dars o'tilmagan." : "Bu filtr bo'yicha o'quvchi yo'q."}
          />
        ) : (
          <div className="max-h-[30rem] divide-y divide-line overflow-y-auto rounded-lg border border-line">
            {visible.map(({ student, group, progress: p }) => {
              const t = TIERS[tierOf(p)]
              return (
                <Link
                  key={student.id}
                  to={ROUTES.studentProfile(student.id)}
                  className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors hover:bg-raised sm:grid-cols-[auto_minmax(0,1.2fr)_minmax(0,1fr)_auto]"
                >
                  <StudentAvatar student={student} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-fg">{student.fullName}</p>
                    <p className="truncate text-xs text-muted">
                      {group?.name ?? '—'} • {rowHint(p)}
                    </p>
                  </div>
                  <div className="col-span-3 flex items-center gap-3 sm:col-span-1">
                    <GoalZoneTrack percent={p.percent} className="flex-1" />
                    <span className="w-16 shrink-0 text-right text-xs num text-muted">
                      {p.earned}/{p.possible}
                    </span>
                  </div>
                  <Badge variant={t.tone} className="num row-start-1 col-start-3 w-12 justify-center sm:col-start-4">
                    {Math.round(p.percent)}%
                  </Badge>
                </Link>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
