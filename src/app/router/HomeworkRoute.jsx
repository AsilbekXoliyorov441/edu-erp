import { Navigate } from 'react-router-dom'
import { ROLES, ROUTES } from '@/shared/config/constants'
import { useAuthStore } from '@/entities/session/model/store'
import { HomeworkPage } from '@/pages/HomeworkPage/HomeworkPage'
import { HomeworkBankPage } from '@/pages/HomeworkBankPage/HomeworkBankPage'

/** `/uy-vazifalari`: a student hands homework in; a teacher keeps and gives it (the bank). */
export function HomeworkRoute() {
  const role = useAuthStore((s) => s.role)
  if (role === ROLES.STUDENT) return <HomeworkPage />
  if (role === ROLES.TEACHER) return <HomeworkBankPage />
  return <Navigate to={ROUTES.DASHBOARD} replace />
}
