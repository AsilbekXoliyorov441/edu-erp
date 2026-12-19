import { useState } from 'react'
import { toast } from 'sonner'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { useStudentPasswordActions } from '@/entities/student/model/store'
import { formatUzDate } from '@/shared/lib/date'

/** Center admin (director / edu_admin) only: shows the student's login and current password. */
export function RevealPasswordButton({ student }) {
  const [revealed, setRevealed] = useState(null)
  const [loading, setLoading] = useState(false)
  const { revealPassword } = useStudentPasswordActions()

  const handleClick = async () => {
    if (revealed) return setRevealed(null)
    setLoading(true)
    try {
      setRevealed(await revealPassword(student.id))
    } catch (err) {
      toast.error(err.data ?? "Parolni ko'rib bo'lmadi")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <Button size="sm" variant="outline"  onClick={handleClick} disabled={loading}>
        {revealed ? <EyeOff /> : <Eye />}
        {revealed ? 'Yashirish' : "Parolni ko'rish"}
      </Button>
      {revealed && (
        <div>
          <p>
            <span>Login: </span>
            <span>{student.login}</span>
          </p>
          <p>
            <span>Parol: </span>
            <span>{revealed.password ?? "noma'lum"}</span>
          </p>
          <p>
            {revealed.initial
              ? "Boshlang'ich parol — o'quvchi hali almashtirmagan"
              : revealed.changedAt
                ? `O'quvchi ${formatUzDate(revealed.changedAt, { withTime: true })} da almashtirgan`
                : "Eski tizimda o'rnatilgan"}
          </p>
        </div>
      )}
    </div>
  )
}

/** Compact variant for roster tables: an eye icon next to the login that reveals the password inline. */
export function InlinePasswordReveal({ student }) {
  const [revealed, setRevealed] = useState(null)
  const [loading, setLoading] = useState(false)
  const { revealPassword } = useStudentPasswordActions()

  const handleClick = async () => {
    if (revealed) return setRevealed(null)
    setLoading(true)
    try {
      setRevealed(await revealPassword(student.id))
    } catch (err) {
      toast.error(err.data ?? "Parolni ko'rib bo'lmadi")
    } finally {
      setLoading(false)
    }
  }

  return (
    <span>
      {revealed && (
        <span
          title={revealed.initial ? "Boshlang'ich parol" : "O'quvchi almashtirgan parol"}
        >
          {revealed.password ?? "noma'lum"}
        </span>
      )}
      <Button
        variant="ghost"
        size="icon"
        onClick={handleClick}
        disabled={loading}
        aria-label={revealed ? 'Parolni yashirish' : "Parolni ko'rish"}
        title={revealed ? 'Parolni yashirish' : "Parolni ko'rish"}
      >
        {revealed ? <EyeOff /> : <Eye />}
      </Button>
    </span>
  )
}
