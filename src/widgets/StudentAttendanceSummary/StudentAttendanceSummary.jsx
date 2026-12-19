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
      <CardContent>
        {stats.trackedCount === 0 ? (
          <EmptyState icon={CalendarCheck} title="Ma'lumot yo'q" description="Hali davomat belgilanmagan." />
        ) : (
          <>
            <AttendanceMeter percent={stats.attendanceRate} label="Umumiy davomat darajasi" />
            <div>
              <div>
                <p>{stats.presentCount}</p>
                <p>Keldi</p>
              </div>
              <div>
                <p>{stats.lateCount}</p>
                <p>Kechikdi</p>
              </div>
              <div>
                <p>{stats.absentCount}</p>
                <p>Kelmadi</p>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
