import { useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { ShieldCheck, Crown, Users2 } from 'lucide-react'
import { Badge } from '@/shared/ui/badge'
import { EmptyState } from '@/shared/ui/empty-state'
import { Switch } from '@/shared/ui/switch'
import { CreateTeacherDialog } from '@/features/manage-teachers/ui/CreateTeacherDialog'
import { CreateEduAdminDialog } from '@/features/manage-teachers/ui/CreateEduAdminDialog'
import { ResetTeacherPasswordDialog } from '@/features/manage-teachers/ui/ResetTeacherPasswordDialog'
import { useTeacherStore } from '@/entities/teacher/model/store'
import { useAuthStore } from '@/entities/session/model/store'
import { TENANT_ROLES } from '@/shared/config/constants'

export function TeachersManagementPage() {
  const teachers = useTeacherStore((s) => s.items)
  const setSuperAdmin = useTeacherStore((s) => s.setSuperAdmin)
  const isDirector = useAuthStore((s) => s.isDirector)
  const [pendingId, setPendingId] = useState(null)

  const handleToggleSuperAdmin = async (teacher, next) => {
    setPendingId(teacher.id)
    try {
      const result = await setSuperAdmin(teacher.id, next)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(next ? `${teacher.fullName} superadmin qilindi` : `${teacher.fullName}dan superadmin huquqi olindi`)
    } finally {
      setPendingId(null)
    }
  }

  return (
    <div>
      <div>
        <p>{teachers.length} ta xodim</p>
        <div>
          {isDirector && <CreateEduAdminDialog />}
          <CreateTeacherDialog />
        </div>
      </div>

      {teachers.length === 0 ? (
        <EmptyState
          icon={Users2}
          title="Hali ustoz yo'q"
          description="Yangi ustoz qo'shib, ularga o'z guruhlarini boshqarish imkonini bering."
          action={<CreateTeacherDialog />}
        />
      ) : (
        <div>
          <table>
            <thead>
              <tr>
                <th>Ustoz</th>
                <th>Username</th>
                <th>Guruhlar</th>
                <th>Superadmin</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {teachers.map((teacher, index) => (
                <motion.tr
                  key={teacher.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.03 }}
                >
                  <td>
                    <div>
                      <span>{teacher.fullName}</span>
                      {teacher.tenantRole === TENANT_ROLES.DIRECTOR && (
                        <Badge variant="coin">
                          <Crown /> Direktor
                        </Badge>
                      )}
                      {teacher.tenantRole === TENANT_ROLES.EDU_ADMIN && (
                        <Badge variant="secondary">
                          <ShieldCheck /> EduSuperAdmin
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td>
                    <span>
                      {teacher.username}
                    </span>
                  </td>
                  <td>{teacher.groupCount} ta guruh</td>
                  <td>
                    {teacher.tenantRole === TENANT_ROLES.DIRECTOR ? (
                      <span>—</span>
                    ) : (
                      <Switch
                        checked={teacher.isSuperAdmin}
                        disabled={pendingId === teacher.id || !isDirector}
                        onCheckedChange={(next) => handleToggleSuperAdmin(teacher, next)}
                      />
                    )}
                  </td>
                  <td>
                    <div>
                      {teacher.tenantRole !== TENANT_ROLES.DIRECTOR && <ResetTeacherPasswordDialog teacher={teacher} />}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
