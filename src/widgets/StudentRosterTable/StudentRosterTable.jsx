import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRightLeft, Eye, KeyRound, Users } from 'lucide-react'
import { StudentAvatar } from '@/entities/student/ui/StudentAvatar'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'
import { RemoveStudentDialog } from '@/features/remove-student/ui/RemoveStudentDialog'
import { TransferStudentsDialog } from '@/features/transfer-student/ui/TransferStudentsDialog'
import { GoalProgressInline } from '@/shared/ui/goal-progress'
import { useCurrentMonthGoal } from '@/entities/monthly-goal/model/store'
import { getStudentBalance } from '@/shared/lib/stats'
import { formatUzDate } from '@/shared/lib/date'
import { ROUTES } from '@/shared/config/constants'
import { useAuthStore } from '@/entities/session/model/store'
import { InlinePasswordReveal } from '@/features/change-password/ui/RevealPasswordButton'
import { SetStudentPasswordDialog } from '@/features/change-password/ui/SetStudentPasswordDialog'


export function StudentRosterTable({ students, transactions }) {
  const [selectedIds, setSelectedIds] = useState([])
  const monthlyGoal = useCurrentMonthGoal()
  const isAdmin = useAuthStore((s) => s.isSuperAdmin)

  if (students.length === 0) {
    return <EmptyState icon={Users} title="O'quvchilar yo'q" description="Guruhga birinchi o'quvchini qo'shing." />
  }

  // Students can leave the roster while a selection is open (a transfer, a removal), so the
  // ids are resolved against the current list rather than trusted as-is.
  const selectedStudents = students.filter((s) => selectedIds.includes(s.id))
  const allSelected = selectedStudents.length === students.length

  const toggleOne = (id) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  const toggleAll = () => setSelectedIds(allSelected ? [] : students.map((s) => s.id))

  return (
    <div>
      {selectedStudents.length > 0 && (
        <div>
          <span>{selectedStudents.length} o'quvchi tanlandi</span>
          <div>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])}>
              Bekor qilish
            </Button>
            <TransferStudentsDialog
              students={selectedStudents}
              onDone={() => setSelectedIds([])}
              trigger={
                <Button size="sm">
                  <ArrowRightLeft /> Boshqa guruhga ko'chirish
                </Button>
              }
            />
          </div>
        </div>
      )}

      <div>
        <table>
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Barchasini tanlash"
                />
              </th>
              <th>O'quvchi</th>
              <th>Qo'shilgan sana</th>
              <th>Login</th>
              {monthlyGoal.active && <th>Oylik maqsad</th>}
              <th>Coinlar</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {students.map((student, index) => (
              <motion.tr
                key={student.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: index * 0.02 }}
              >
                <td>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(student.id)}
                    onChange={() => toggleOne(student.id)}
                    aria-label={`${student.fullName} — tanlash`}
                  />
                </td>
                <td>
                  <Link to={ROUTES.studentProfile(student.id)}>
                    <StudentAvatar student={student} size="sm" />
                    <span>{student.fullName}</span>
                  </Link>
                </td>
                <td>{formatUzDate(student.joinedAt)}</td>
                <td>
                  <span>
                    <KeyRound />
                    {student.login}
                  </span>
                  {isAdmin && <InlinePasswordReveal student={student} />}
                  <SetStudentPasswordDialog student={student} />
                </td>
                {monthlyGoal.active && (
                  <td>
                    <GoalProgressInline progress={monthlyGoal.progress.get(student.id)} />
                  </td>
                )}
                <td>
                  <Badge variant="coin">{getStudentBalance(student.id, transactions)} coin</Badge>
                </td>
                <td>
                  <div>
                    <Button asChild variant="ghost" size="icon">
                      <Link to={ROUTES.studentProfile(student.id)} aria-label="Profilni ko'rish">
                        <Eye />
                      </Link>
                    </Button>
                    <TransferStudentsDialog students={[student]} />
                    <RemoveStudentDialog student={student} />
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
