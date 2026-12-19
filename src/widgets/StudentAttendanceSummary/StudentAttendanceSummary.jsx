import { CalendarCheck } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { EmptyState } from '@/shared/ui/empty-state'
import { AttendanceMeter } from '@/shared/ui/attendance-meter'
import { getStudentAttendanceStats } from '@/shared/lib/stats'

export function StudentAttendanceSummary({ studentId, attendance }) {
  const stats = getStudentAttendanceStats(studentId, attendance)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Davomat
        </CardTitle>
        <CardDescription>Barcha darslardagi qatnashish ko'rsatkichi</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        {stats.trackedCount === 0 ? (
          <EmptyState icon={CalendarCheck} title="Ma'lumot yo'q" description="Hali davomat belgilanmagan." />
        ) : (
          <>
            <AttendanceMeter percent={stats.attendanceRate} label="Umumiy davomat darajasi" />
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-raised p-3 text-center">
                <p className="text-lg font-semibold text-ok">{stats.presentCount}</p>
                <p className="text-xs text-muted">Keldi</p>
              </div>
              <div className="rounded-xl bg-raised p-3 text-center">
                <p className="text-lg font-semibold text-warn">{stats.lateCount}</p>
                <p className="text-xs text-muted">Kechikdi</p>
              </div>
              <div className="rounded-xl bg-raised p-3 text-center">
                <p className="text-lg font-semibold text-danger">{stats.absentCount}</p>
                <p className="text-xs text-muted">Kelmadi</p>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
