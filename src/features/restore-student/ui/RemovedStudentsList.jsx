import { useState } from 'react'
import { toast } from 'sonner'
import { ChevronDown, Coins, RotateCcw, UserX } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { useStudentStore } from '@/entities/student/model/store'
import { getStudentBalance } from '@/shared/lib/stats/balance'
import { STUDENT_STATUS } from '@/shared/config/constants'

/** Students removed from this group, with a one-click restore. Removing only flips the
 * status, so restoring brings back the same student with all coins and history. */
export function RemovedStudentsList({ students, transactions }) {
  const [open, setOpen] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const updateStatus = useStudentStore((s) => s.updateStatus)

  if (students.length === 0) return null

  const restore = async (student) => {
    setBusyId(student.id)
    try {
      await updateStatus(student.id, STUDENT_STATUS.ACTIVE)
      toast.success(`${student.fullName} guruhga qaytarildi — coinlari bilan`)
    } catch (err) {
      toast.error(err?.data ?? "Qaytarib bo'lmadi. Qaytadan urinib ko'ring.")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span>
          <UserX /> Chiqarilgan o'quvchilar ({students.length})
        </span>
        <ChevronDown />
      </button>

      {open && (
        <ul>
          {students.map((student) => (
            <li key={student.id}>
              <div>
                <p>{student.fullName}</p>
                <p>
                  <Coins /> {getStudentBalance(student.id, transactions)} coin saqlangan
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={busyId === student.id}
                onClick={() => restore(student)}
              >
                <RotateCcw /> Qaytarish
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
