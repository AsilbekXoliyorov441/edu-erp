import { useState } from 'react'
import { Calendar, ChevronDown } from 'lucide-react'
import { EmptyState } from '@/shared/ui/empty-state'
import { Badge } from '@/shared/ui/badge'
import { AttendanceMeter } from '@/shared/ui/attendance-meter'
import { StudentAvatar } from '@/entities/student/ui/StudentAvatar'
import { getGroupAttendanceOverview } from '@/shared/lib/stats'
import { formatUzDate, getMonthLabel } from '@/shared/lib/date'

const STATUS_LABEL = { present: 'Keldi', late: 'Kechikdi', absent: 'Kelmadi' }

/** Group's attendance history, one row per lesson (session) — expands to show who was
 * present/late/absent that day. Lessons saved before attendance existed have no records,
 * so they simply show 0/0/0 rather than being counted as absences. */
export function AttendanceHistory({ lessons, attendance, students }) {
  const [expandedId, setExpandedId] = useState(null)
  const sorted = [...lessons].sort((a, b) => b.lessonNumber - a.lessonNumber)
  const overview = getGroupAttendanceOverview(lessons, attendance)
  const studentById = new Map(students.map((s) => [s.id, s]))

  if (sorted.length === 0) {
    return <EmptyState icon={Calendar} title="Davomat yo'q" description="Hali birorta dars o'tkazilmagan." />
  }

  return (
    <div>
      <div>
        <AttendanceMeter percent={overview.attendanceRate} label="Guruhning umumiy davomat darajasi" />
        <div>
          <span>✓ {overview.presentCount} keldi</span>
          <span>⏱ {overview.lateCount} kechikdi</span>
          <span>✕ {overview.absentCount} kelmadi</span>
        </div>
      </div>

      <div>
        {sorted.map((lesson) => {
          const records = attendance.filter((a) => a.lessonId === lesson.id)
          const presentCount = records.filter((r) => r.status === 'present').length
          const lateCount = records.filter((r) => r.status === 'late').length
          const absentCount = records.filter((r) => r.status === 'absent').length
          const isExpanded = expandedId === lesson.id

          return (
            <div key={lesson.id}>
              <button
                type="button"
                onClick={() => setExpandedId(isExpanded ? null : lesson.id)}
              >
                <div>
                  <div>
                    <p>
                      {lesson.lessonNumber}-dars{' '}
                      <span>• {getMonthLabel(lesson.monthIndex)}</span>
                    </p>
                    <p>{formatUzDate(lesson.date, { withTime: true })}</p>
                  </div>
                </div>
                <div>
                  <Badge variant="success">✓ {presentCount}</Badge>
                  <Badge variant="warning">⏱ {lateCount}</Badge>
                  <Badge variant="destructive">✕ {absentCount}</Badge>
                  <ChevronDown />
                </div>
              </button>

              {isExpanded && (
                <div>
                  {records.map((record) => {
                    const student = studentById.get(record.studentId)
                    if (!student) return null
                    return (
                      <div
                        key={record.id}
                      >
                        <div>
                          <StudentAvatar student={student} size="sm" />
                          <span>{student.fullName}</span>
                        </div>
                        <span>
                          {STATUS_LABEL[record.status]}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
