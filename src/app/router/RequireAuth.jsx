import { Navigate, useLocation } from 'react-router-dom'
import { ShieldOff } from 'lucide-react'
import { ROLES, ROUTES } from '@/shared/config/constants'
import { useAuthStore } from '@/entities/session/model/store'

export function RequireAuth({ children }) {
  const role = useAuthStore((s) => s.role)
  const centerActive = useAuthStore((s) => s.centerActive)
  const logout = useAuthStore((s) => s.logout)
  const location = useLocation()

  if (!role) return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />

  if (role !== ROLES.PLATFORM_ADMIN && !centerActive) {
    return (
      <div>
        <ShieldOff />
        <div>
          <p>Markazingiz faoliyati to'xtatilgan</p>
          <p>Obuna muddati tugagan yoki markaz bloklangan. Administratorga murojaat qiling.</p>
        </div>
        <button type="button" onClick={logout}>
          Chiqish
        </button>
      </div>
    )
  }

  return children
}
