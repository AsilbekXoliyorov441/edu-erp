import { Stat } from '@/shared/ui/page'
import { useGroupStore } from '@/entities/group/model/store'
import { useStudentStore } from '@/entities/student/model/store'
import { useLessonStore } from '@/entities/lesson/model/store'
import { useCoinEntryStore } from '@/entities/coin-entry/model/store'
import { useTransactionStore } from '@/entities/transaction/model/store'
import { getDashboardOverview } from '@/shared/lib/stats'
import { getCurrentCalendarMonthLabel } from '@/shared/lib/date'

const fmt = (n) => Number(n ?? 0).toLocaleString('uz-UZ').replace(/,/g, ' ')

/** The centre in four figures. Plain numbers with what they are: no icon squares. */
export function StatsOverview() {
  const groups = useGroupStore((s) => s.items)
  const students = useStudentStore((s) => s.items)
  const lessons = useLessonStore((s) => s.items)
  const coinEntries = useCoinEntryStore((s) => s.items)
  const transactions = useTransactionStore((s) => s.items)

  const overview = getDashboardOverview({ groups, students, coinEntries, lessons, transactions })

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Stat label="Faol o'quvchilar" value={fmt(overview.totalStudents)} />
      <Stat label="Guruhlar" value={fmt(overview.totalGroups)} />
      <Stat label="Jami berilgan coin" value={fmt(overview.totalCoinsDistributed)} />
      <Stat label="Shu oy berilgan coin" value={fmt(overview.coinsThisMonth)} note={getCurrentCalendarMonthLabel()} />
    </div>
  )
}
