import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import { Card } from '@/shared/ui/card'
import { Table, THead, Th, TBody, Tr, Td } from '@/shared/ui/table'
import { Bar, Kpi } from '@/shared/ui/metric'
import { fmtNum } from '@/shared/ui/metric-tone'
import { Badge } from '@/shared/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { EmptyState } from '@/shared/ui/empty-state'
import { StudentAvatar } from '@/entities/student/ui/StudentAvatar'
import { MonthlyGoalCard } from '@/widgets/MonthlyGoal/MonthlyGoalCard'
import { useAuthStore } from '@/entities/session/model/store'
import { useGroupStore } from '@/entities/group/model/store'
import { useStudentStore } from '@/entities/student/model/store'
import { useLessonStore } from '@/entities/lesson/model/store'
import { useStudentStats } from '@/entities/student-stats/model/store'
import { getLeaderboardFromStats } from '@/shared/lib/stats'
import { ROLES, ROUTES } from '@/shared/config/constants'
import { cn } from '@/shared/lib/utils'

/** The first three, side by side: second, first, third, the first one raised. */
function Podium({ entries, groupName, selfId }) {
  const order = [entries[1], entries[0], entries[2]].filter(Boolean)
  const height = { 1: 'sm:pt-10', 2: 'sm:pt-5', 3: 'sm:pt-2' }
  return (
    <section aria-label="Eng yaxshi uchtalik" className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
      {order.map((e) => (
        <Link
          key={e.student.id}
          to={ROUTES.studentProfile(e.student.id)}
          className={cn(
            'flex flex-col items-center gap-2 rounded-2xl border px-4 pb-5 text-center transition-colors',
            e.rank === 1 ? 'border-brand bg-brand pt-6 text-on-brand hover:bg-brand-hover' : 'border-line bg-surface pt-5 hover:border-brand/50',
            height[e.rank],
            e.student.id === selfId && 'ring-2 ring-brand ring-offset-2 ring-offset-canvas',
          )}
        >
          <span className={cn('text-xs font-semibold tracking-[0.06em] uppercase', e.rank === 1 ? 'text-white/80' : 'text-faint')}>
            {e.rank}-o'rin
          </span>
          <StudentAvatar student={e.student} size="lg" className={e.rank === 1 ? 'ring-4 ring-white/30' : ''} />
          <span className="flex flex-col">
            <span className="truncate text-base font-semibold">{e.student.fullName}</span>
            <span className={cn('text-xs', e.rank === 1 ? 'text-white/75' : 'text-faint')}>{groupName(e.student.groupId)}</span>
          </span>
          <span className={cn('num text-2xl font-semibold tracking-[-0.02em]', e.rank === 1 ? 'text-white' : 'text-fg')}>
            {fmtNum(e.total)} <span className={cn('text-sm font-medium', e.rank === 1 ? 'text-white/75' : 'text-muted')}>coin</span>
          </span>
        </Link>
      ))}
    </section>
  )
}

export function LeaderboardPage() {
  const role = useAuthStore((s) => s.role)
  const userId = useAuthStore((s) => s.userId)
  const groups = useGroupStore((s) => s.items)
  const students = useStudentStore((s) => s.items)
  const lessons = useLessonStore((s) => s.items)
  const stats = useStudentStats()

  const [groupId, setGroupId] = useState('all')
  const [period, setPeriod] = useState('all')

  const monthOptions = useMemo(() => [...new Set(lessons.map((l) => l.monthIndex))].sort((a, b) => a - b), [lessons])
  const scopedGroupId = groupId === 'all' ? undefined : groupId

  const ranking = useMemo(
    () =>
      getLeaderboardFromStats(students, stats, {
        groupId: scopedGroupId,
        monthIndex: period === 'all' ? undefined : Number(period),
      }),
    [period, students, stats, scopedGroupId],
  )

  const groupNameById = new Map(groups.map((g) => [g.id, g.name]))
  const groupName = (id) => groupNameById.get(id) ?? '—'
  const total = ranking.reduce((s, r) => s + r.total, 0)
  const top = ranking[0]?.total ?? 0
  const sorted = ranking.map((r) => r.total).sort((a, b) => a - b)
  const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0

  return (
    <div className="flex flex-col gap-5">
      {role === ROLES.STUDENT && <MonthlyGoalCard studentId={userId} isSelf compact />}

      <div className="flex flex-wrap items-center gap-3">
        <Select value={groupId} onValueChange={setGroupId}>
          <SelectTrigger className="w-48">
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

        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Davr" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Umumiy balans</SelectItem>
            {monthOptions.map((m) => (
              <SelectItem key={m} value={String(m)}>
                {m}-oyda yig'ilgan
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {ranking.length === 0 ? (
        <Card>
          <EmptyState icon={Trophy} title="Reyting bo'sh" description="Bu filtr bo'yicha hali o'quvchi topilmadi." />
        </Card>
      ) : (
        <>
          <Podium entries={ranking.slice(0, 3)} groupName={groupName} selfId={role === ROLES.STUDENT ? userId : null} />

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Reytingda" value={ranking.length} unit="o'quvchi" />
            <Kpi label="Jami coin" value={fmtNum(total)} note={period === 'all' ? 'joriy balanslar yig‘indisi' : `${period}-oyda yig‘ilgan`} />
            <Kpi label="O'rtacha" value={fmtNum(total / ranking.length)} unit="coin" note={`Mediana: ${fmtNum(median)}`} />
            <Kpi label="1-o'rin bilan farq" value={ranking[1] ? fmtNum(ranking[0].total - ranking[1].total) : '—'} unit="coin" note="1- va 2-o'rin orasida" />
          </div>

          <Table label="Reyting">
            <THead>
              <Th width="w-14" align="end">#</Th>
              <Th>O'quvchi</Th>
              <Th className="max-md:hidden">Guruh</Th>
              <Th width="w-64" className="max-lg:hidden">Yetakchiga nisbatan</Th>
              <Th align="end" width="w-28">Coin</Th>
            </THead>
            <TBody>
              {ranking.map((entry) => {
                const isSelf = role === ROLES.STUDENT && entry.student.id === userId
                return (
                  <Tr key={entry.student.id} selected={isSelf}>
                    <Td align="end" className="font-semibold text-faint">{entry.rank}</Td>
                    <Td>
                      <Link to={ROUTES.studentProfile(entry.student.id)} className="flex items-center gap-2.5">
                        <StudentAvatar student={entry.student} size="sm" />
                        <span className="truncate font-medium text-fg hover:underline">{entry.student.fullName}</span>
                        {isSelf && <Badge>Siz</Badge>}
                      </Link>
                    </Td>
                    <Td className="text-muted max-md:hidden">{groupName(entry.student.groupId)}</Td>
                    <Td className="max-lg:hidden">
                      <Bar value={top ? (entry.total / top) * 100 : 0} />
                    </Td>
                    <Td align="end" className="font-semibold text-fg">{fmtNum(entry.total)}</Td>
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
