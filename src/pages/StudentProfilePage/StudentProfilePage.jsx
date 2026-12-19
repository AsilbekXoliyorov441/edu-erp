import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { ArrowLeft, Calendar, Gift as GiftIconLucide, Users2 } from 'lucide-react'
import { Card, CardContent } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { AnimatedNumber } from '@/shared/ui/animated-number'
import { EmptyState } from '@/shared/ui/empty-state'
import { StudentAvatar } from '@/entities/student/ui/StudentAvatar'
import { StudentCharts } from '@/widgets/StudentCharts/StudentCharts'
import { StudentLessonProgress } from '@/widgets/StudentLessonProgress/StudentLessonProgress'
import { StudentAttendanceSummary } from '@/widgets/StudentAttendanceSummary/StudentAttendanceSummary'
import { StudentTimeline } from '@/widgets/StudentTimeline/StudentTimeline'
import { GiftGrid } from '@/widgets/GiftGrid/GiftGrid'
import { MonthlyGoalCard } from '@/widgets/MonthlyGoal/MonthlyGoalCard'
import { RedeemGiftDialog } from '@/features/redeem-gift/ui/RedeemGiftDialog'
import { AvatarRemoveButton, AvatarUploadButton } from '@/features/upload-avatar/ui/AvatarUploadButton'
import { OrderGiftDialog } from '@/features/order-gift/ui/OrderGiftDialog'
import { ResetPinButton } from '@/features/manage-orders/ui/ResetPinButton'
import { ChangePasswordDialog } from '@/features/change-password/ui/ChangePasswordDialog'
import { RevealPasswordButton } from '@/features/change-password/ui/RevealPasswordButton'
import { useGiftOrders } from '@/entities/gift-order/model/store'
import { getReservedCoins } from '@/entities/gift-order/model/status'
import { useAuthStore } from '@/entities/session/model/store'
import { useStudentStore } from '@/entities/student/model/store'
import { useGroupStore } from '@/entities/group/model/store'
import { useLessonStore } from '@/entities/lesson/model/store'
import { useCoinEntryStore } from '@/entities/coin-entry/model/store'
import { useTransactionStore } from '@/entities/transaction/model/store'
import { useGiftStore } from '@/entities/gift/model/store'
import { useAttendanceStore } from '@/entities/attendance/model/store'
import { getStudentBalance, getLeaderboardFromStats } from '@/shared/lib/stats'
import { useStudentStats } from '@/entities/student-stats/model/store'
import { formatUzDate } from '@/shared/lib/date'
import { ROLES, ROUTES } from '@/shared/config/constants'

export function StudentProfilePage() {
  const { studentId } = useParams()
  const role = useAuthStore((s) => s.role)
  const userId = useAuthStore((s) => s.userId)
  const isAdmin = useAuthStore((s) => s.isSuperAdmin)

  const students = useStudentStore((s) => s.items)
  const groups = useGroupStore((s) => s.items)
  const lessons = useLessonStore((s) => s.items)
  const coinEntries = useCoinEntryStore((s) => s.items)
  const transactions = useTransactionStore((s) => s.items)
  const gifts = useGiftStore((s) => s.items)
  const attendance = useAttendanceStore((s) => s.items)
  const { items: orders } = useGiftOrders()
  const stats = useStudentStats()

  const isBlocked = role === ROLES.STUDENT && studentId !== userId

  useEffect(() => {
    if (isBlocked) toast.error("Faqat o'z profilingizni to'liq ko'rishingiz mumkin")
  }, [isBlocked])

  if (isBlocked) return <Navigate to={ROUTES.studentProfile(userId)} replace />

  const student = students.find((s) => s.id === studentId)

  if (!student) {
    return (
      <EmptyState
        icon={Users2}
        title="O'quvchi topilmadi"
        description="Bu o'quvchi o'chirilgan yoki mavjud emas."
        action={
          <Button asChild variant="outline">
            <Link to={ROUTES.LEADERBOARD}>Reytingga qaytish</Link>
          </Button>
        }
      />
    )
  }

  const group = groups.find((g) => g.id === student.groupId)
  const balance = getStudentBalance(student.id, transactions)
  const rankEntry = getLeaderboardFromStats(students, stats, { groupId: student.groupId }).find(
    (e) => e.student.id === student.id,
  )
  const canManage = role === ROLES.TEACHER
  const isSelf = role === ROLES.STUDENT && student.id === userId
  const available = balance - getReservedCoins(orders, student.id)
  const backTo = canManage && student.groupId ? ROUTES.groupDetail(student.groupId) : ROUTES.LEADERBOARD

  return (
    <div>
      <Link to={backTo}>
        <ArrowLeft  aria-hidden="true" /> {canManage ? (group?.name ?? 'Guruh') : 'Reyting'}
      </Link>

      <section aria-label="O'quvchi">
        <div>
          <div>
            <div>
              <div>
                <StudentAvatar student={student} size="lg" />
                {isSelf && <AvatarUploadButton />}
              </div>
              {isSelf && student.avatar && <AvatarRemoveButton />}
            </div>
            <div>
              <h1>{student.fullName}</h1>
              <p>
                {group && <span>{group.name}</span>}
                <span>
                  <Calendar  aria-hidden="true" /> {formatUzDate(student.joinedAt)} dan beri
                </span>
                {canManage && <span>{student.hasPurchasePin ? "Xarid PIN o'rnatilgan" : "Xarid PIN yo'q"}</span>}
              </p>
              {isSelf && !student.avatar && <p>Profil rasmini qo'shing.</p>}
            </div>
          </div>
          <div>
            <div>
              <p>Balans</p>
              <p>
                <AnimatedNumber value={balance} /> <span>coin</span>
              </p>
            </div>
            <div>
              <p>Ishlatsa bo'ladi</p>
              <p>{available}</p>
            </div>
            {rankEntry && (
              <div>
                <p>Guruhda</p>
                <p>#{rankEntry.rank}</p>
              </div>
            )}
          </div>
        </div>
        {(canManage || isSelf) && (
          <div>
            {canManage && student.hasPurchasePin && <ResetPinButton student={student} />}
            {isSelf && <ChangePasswordDialog />}
            {canManage && isAdmin && <RevealPasswordButton student={student} />}
          </div>
        )}
      </section>

      <MonthlyGoalCard studentId={student.id} isSelf={role === ROLES.STUDENT} />

      <div>
        <div>
          <StudentLessonProgress studentId={student.id} group={group} lessons={lessons} coinEntries={coinEntries} />
        </div>
        <StudentAttendanceSummary studentId={student.id} attendance={attendance} />
      </div>

      <StudentCharts studentId={student.id} coinEntries={coinEntries} lessons={lessons} attendance={attendance} />

      <div>
        <Card>
          <CardContent>
            <h3>Tarix</h3>
            <StudentTimeline studentId={student.id} transactions={transactions} coinEntries={coinEntries} gifts={gifts} />
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <h3>
              <GiftIconLucide /> Coin Market
            </h3>
            <GiftGrid
              gifts={gifts}
              balance={isSelf ? available : balance}
              showLink={canManage}
              actions={(gift, affordable) => {
                if (isSelf) {
                  return affordable ? (
                    <OrderGiftDialog
                      gift={gift}
                      available={available}
                      trigger={
                        <Button size="sm">
                          Buyurtma berish
                        </Button>
                      }
                    />
                  ) : (
                    <Button size="sm" variant="outline"  disabled>
                      Yetarli emas
                    </Button>
                  )
                }
                if (!canManage) return null
                if (!affordable) {
                  return (
                    <Button size="sm" variant="outline"  disabled>
                      Yetarli emas
                    </Button>
                  )
                }
                return (
                  <RedeemGiftDialog
                    student={student}
                    gift={gift}
                    trigger={
                      <Button size="sm">
                        Sovg'a berish
                      </Button>
                    }
                  />
                )
              }}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
