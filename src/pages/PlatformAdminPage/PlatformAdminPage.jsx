import { motion } from 'framer-motion'
import { Building2, Users2, GraduationCap, Wallet, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { Stat } from '@/shared/ui/page'
import { Card, CardContent } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Switch } from '@/shared/ui/switch'
import { EmptyState } from '@/shared/ui/empty-state'
import { Meter } from '@/shared/ui/meter'
import { cn } from '@/shared/lib/utils'
import { useCenterStore } from '@/entities/center/model/store'
import { CreateCenterDialog } from '@/features/manage-centers/ui/CreateCenterDialog'
import { CreateDirectorDialog } from '@/features/manage-centers/ui/CreateDirectorDialog'
import { RenewSubscriptionDialog } from '@/features/manage-centers/ui/RenewSubscriptionDialog'

const somFormatter = (n) => `${Math.round(n ?? 0).toLocaleString('uz-UZ')} so'm`
const dateFormatter = (iso) => new Date(iso).toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' })

function StatTile({ label, value, formatter }) {
  return <Stat label={label} value={formatter ? formatter(value) : value} />
}

function TrendBadge({ percent }) {
  if (percent > 0.5) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-ok">
        <TrendingUp className="size-3.5" /> +{Math.round(percent)}%
      </span>
    )
  }
  if (percent < -0.5) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-danger">
        <TrendingDown className="size-3.5" /> {Math.round(percent)}%
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted">
      <Minus className="size-3.5" /> 0%
    </span>
  )
}

export function PlatformAdminPage() {
  const centers = useCenterStore((s) => s.items)
  const updateStatus = useCenterStore((s) => s.updateStatus)

  const totalStudents = centers.reduce((sum, c) => sum + c.studentCount, 0)
  const totalActiveLast30 = centers.reduce((sum, c) => sum + c.activeLast30, 0)
  const totalMonthlyRevenue = centers.reduce((sum, c) => sum + (c.status === 'active' ? c.subscriptionPrice : 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-fg">Platforma SuperAdmin</h2>
          <p className="text-sm text-muted">O'quv markazlar, obuna va foydalanish statistikasi</p>
        </div>
        <CreateCenterDialog />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile index={0} icon={Building2} label="Jami markazlar" value={centers.length} />
        <StatTile index={1} icon={GraduationCap} label="Jami faol o'quvchilar" value={totalStudents} />
        <StatTile index={2} icon={Users2} label="Oxirgi 30 kunda faol" value={totalActiveLast30} />
        <StatTile index={3} icon={Wallet} label="Oylik obuna daromadi" value={totalMonthlyRevenue} formatter={somFormatter} />
      </div>

      {centers.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Hali markaz yo'q"
          description="Birinchi o'quv markazni qo'shib, unga direktor tayinlang."
          action={<CreateCenterDialog />}
        />
      ) : (
        <Card>
          <CardContent className="overflow-x-auto pt-5">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-line/60 text-left text-xs text-muted">
                  <th className="py-2.5 font-medium">Markaz</th>
                  <th className="py-2.5 font-medium">Direktor</th>
                  <th className="py-2.5 font-medium">O'quvchilar</th>
                  <th className="py-2.5 font-medium">Foydalanish</th>
                  <th className="py-2.5 font-medium">Coin narxi</th>
                  <th className="py-2.5 font-medium">Obuna</th>
                  <th className="py-2.5 font-medium">Faol</th>
                  <th className="py-2.5" />
                </tr>
              </thead>
              <tbody>
                {centers.map((center, index) => (
                  <motion.tr
                    key={center.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.03 }}
                    className="border-b border-line/40 last:border-0 align-top"
                  >
                    <td className="py-3">
                      <p className="font-medium text-fg">{center.name}</p>
                      <p className="text-xs text-muted">
                        {center.groupCount} guruh · {center.teacherCount} xodim
                      </p>
                    </td>
                    <td className="py-3">
                      {center.directorFullName ? (
                        <div>
                          <p className="text-fg">{center.directorFullName}</p>
                          <p className="font-mono text-xs text-muted">{center.directorUsername}</p>
                        </div>
                      ) : (
                        <CreateDirectorDialog centerId={center.id} centerName={center.name} />
                      )}
                    </td>
                    <td className="py-3 text-muted">{center.studentCount}</td>
                    <td className="py-3">
                      <Meter percent={center.usagePercent} className="w-28" />
                      <div className="mt-1 flex items-center gap-2">
                        <span className="text-xs text-muted">{center.activeLast30} faol / 30 kun</span>
                        <TrendBadge percent={center.trendPercent} />
                      </div>
                    </td>
                    <td className="py-3 text-muted">{center.coinPriceSom ? `${center.coinPriceSom} so'm` : '—'}</td>
                    <td className="py-3">
                      <p className={cn('text-fg', center.isExpired && 'text-danger')}>
                        {somFormatter(center.subscriptionPrice)}
                      </p>
                      <p className={cn('text-xs text-muted', center.isExpired && 'text-danger')}>
                        {center.isExpired ? "muddati tugagan: " : 'tugash sanasi: '}
                        {dateFormatter(center.subscriptionEndsAt)}
                      </p>
                      <div className="mt-1">
                        <RenewSubscriptionDialog centerId={center.id} centerName={center.name} currentPrice={center.subscriptionPrice} />
                      </div>
                    </td>
                    <td className="py-3">
                      <Switch
                        checked={center.status === 'active'}
                        onCheckedChange={(next) => updateStatus(center.id, next ? 'active' : 'suspended')}
                      />
                    </td>
                    <td className="py-3">
                      {center.isExpired && <Badge variant="destructive">Muddati tugagan</Badge>}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
