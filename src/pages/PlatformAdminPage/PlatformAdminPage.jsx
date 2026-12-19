import { motion } from 'framer-motion'
import { Building2, Users2, GraduationCap, Wallet, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { Stat } from '@/shared/ui/page'
import { Card, CardContent } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Switch } from '@/shared/ui/switch'
import { EmptyState } from '@/shared/ui/empty-state'
import { Meter } from '@/shared/ui/meter'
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
      <span>
        <TrendingUp /> +{Math.round(percent)}%
      </span>
    )
  }
  if (percent < -0.5) {
    return (
      <span>
        <TrendingDown /> {Math.round(percent)}%
      </span>
    )
  }
  return (
    <span>
      <Minus /> 0%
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
    <div>
      <div>
        <div>
          <h2>Platforma SuperAdmin</h2>
          <p>O'quv markazlar, obuna va foydalanish statistikasi</p>
        </div>
        <CreateCenterDialog />
      </div>

      <div>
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
          <CardContent>
            <table>
              <thead>
                <tr>
                  <th>Markaz</th>
                  <th>Direktor</th>
                  <th>O'quvchilar</th>
                  <th>Foydalanish</th>
                  <th>Coin narxi</th>
                  <th>Obuna</th>
                  <th>Faol</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {centers.map((center, index) => (
                  <motion.tr
                    key={center.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <td>
                      <p>{center.name}</p>
                      <p>
                        {center.groupCount} guruh · {center.teacherCount} xodim
                      </p>
                    </td>
                    <td>
                      {center.directorFullName ? (
                        <div>
                          <p>{center.directorFullName}</p>
                          <p>{center.directorUsername}</p>
                        </div>
                      ) : (
                        <CreateDirectorDialog centerId={center.id} centerName={center.name} />
                      )}
                    </td>
                    <td>{center.studentCount}</td>
                    <td>
                      <Meter percent={center.usagePercent} />
                      <div>
                        <span>{center.activeLast30} faol / 30 kun</span>
                        <TrendBadge percent={center.trendPercent} />
                      </div>
                    </td>
                    <td>{center.coinPriceSom ? `${center.coinPriceSom} so'm` : '—'}</td>
                    <td>
                      <p>
                        {somFormatter(center.subscriptionPrice)}
                      </p>
                      <p>
                        {center.isExpired ? "muddati tugagan: " : 'tugash sanasi: '}
                        {dateFormatter(center.subscriptionEndsAt)}
                      </p>
                      <div>
                        <RenewSubscriptionDialog centerId={center.id} centerName={center.name} currentPrice={center.subscriptionPrice} />
                      </div>
                    </td>
                    <td>
                      <Switch
                        checked={center.status === 'active'}
                        onCheckedChange={(next) => updateStatus(center.id, next ? 'active' : 'suspended')}
                      />
                    </td>
                    <td>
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
