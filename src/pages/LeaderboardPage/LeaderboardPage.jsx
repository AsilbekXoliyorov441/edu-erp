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

/** The first three, side by side: second, first, third, the first one raised. */
function Podium({ entries, groupName }) {
  const order = [entries[1], entries[0], entries[2]].filter(Boolean)
    return (
    <section aria-label="Eng yaxshi uchtalik">
      {order.map((e) => (
        <Link
          key={e.student.id}
          to={ROUTES.studentProfile(e.student.id)}
        >
          <span>
            {e.rank}-o'rin
          </span>
          <StudentAvatar student={e.student} size="lg" />
          <span>
            <span>{e.student.fullName}</span>
            <span>{groupName(e.student.groupId)}</span>
          </span>
          <span>
            {fmtNum(e.total)} <span>coin</span>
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
    <div>
      {role === ROLES.STUDENT && <MonthlyGoalCard studentId={userId} isSelf compact />}

      <div>
        <Select value={groupId} onValueChange={setGroupId}>
          <SelectTrigger>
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
          <SelectTrigger>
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

          <div>
            <Kpi label="Reytingda" value={ranking.length} unit="o'quvchi" />
            <Kpi label="Jami coin" value={fmtNum(total)} note={period === 'all' ? 'joriy balanslar yig‘indisi' : `${period}-oyda yig‘ilgan`} />
            <Kpi label="O'rtacha" value={fmtNum(total / ranking.length)} unit="coin" note={`Mediana: ${fmtNum(median)}`} />
            <Kpi label="1-o'rin bilan farq" value={ranking[1] ? fmtNum(ranking[0].total - ranking[1].total) : '—'} unit="coin" note="1- va 2-o'rin orasida" />
          </div>

          <Table label="Reyting">
            <THead>
              <Th align="end">#</Th>
              <Th>O'quvchi</Th>
              <Th>Guruh</Th>
              <Th >Yetakchiga nisbatan</Th>
              <Th align="end">Coin</Th>
            </THead>
            <TBody>
              {ranking.map((entry) => {
                const isSelf = role === ROLES.STUDENT && entry.student.id === userId
                return (
                  <Tr key={entry.student.id} selected={isSelf}>
                    <Td align="end">{entry.rank}</Td>
                    <Td>
                      <Link to={ROUTES.studentProfile(entry.student.id)}>
                        <StudentAvatar student={entry.student} size="sm" />
                        <span>{entry.student.fullName}</span>
                        {isSelf && <Badge>Siz</Badge>}
                      </Link>
                    </Td>
                    <Td>{groupName(entry.student.groupId)}</Td>
                    <Td>
                      <Bar value={top ? (entry.total / top) * 100 : 0} />
                    </Td>
                    <Td align="end">{fmtNum(entry.total)}</Td>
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
