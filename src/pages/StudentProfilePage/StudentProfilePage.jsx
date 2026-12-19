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
    <div className="space-y-6">
      <Link to={backTo} className="inline-flex w-fit items-center gap-1.5 text-sm text-faint transition-colors hover:text-fg">
        <ArrowLeft className="size-[15px]" aria-hidden="true" /> {canManage ? (group?.name ?? 'Guruh') : 'Reyting'}
      </Link>

      <section aria-label="O'quvchi" className="overflow-hidden rounded-2xl bg-brand text-on-brand">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-center gap-1.5">
              <div className="relative">
                <StudentAvatar student={student} size="lg" className="size-20 text-xl ring-4 ring-white/25" />
                {isSelf && <AvatarUploadButton className="absolute -right-1 -bottom-1" />}
              </div>
              {isSelf && student.avatar && <AvatarRemoveButton />}
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-[-0.02em]">{student.fullName}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/80">
                {group && <span>{group.name}</span>}
                <span className="flex items-center gap-1">
                  <Calendar className="size-3.5" aria-hidden="true" /> {formatUzDate(student.joinedAt)} dan beri
                </span>
                {canManage && <span>{student.hasPurchasePin ? "Xarid PIN o'rnatilgan" : "Xarid PIN yo'q"}</span>}
              </p>
              {isSelf && !student.avatar && <p className="mt-1 text-xs text-white/70">Profil rasmini qo'shing.</p>}
            </div>
          </div>
          <div className="flex items-stretch gap-px overflow-hidden rounded-xl bg-white/20">
            <div className="bg-brand-hover/60 px-4 py-3">
              <p className="text-xs text-white/75">Balans</p>
              <p className="num text-2xl font-semibold">
                <AnimatedNumber value={balance} /> <span className="text-sm font-medium text-white/75">coin</span>
              </p>
            </div>
            <div className="bg-brand-hover/60 px-4 py-3">
              <p className="text-xs text-white/75">Ishlatsa bo'ladi</p>
              <p className="num text-2xl font-semibold">{available}</p>
            </div>
            {rankEntry && (
              <div className="bg-brand-hover/60 px-4 py-3">
                <p className="text-xs text-white/75">Guruhda</p>
                <p className="num text-2xl font-semibold">#{rankEntry.rank}</p>
              </div>
            )}
          </div>
        </div>
        {(canManage || isSelf) && (
          <div className="flex flex-wrap items-center gap-2 border-t border-white/15 bg-surface px-6 py-2.5 text-fg">
            {canManage && student.hasPurchasePin && <ResetPinButton student={student} />}
            {isSelf && <ChangePasswordDialog />}
            {canManage && isAdmin && <RevealPasswordButton student={student} />}
          </div>
        )}
      </section>

      <MonthlyGoalCard studentId={student.id} isSelf={role === ROLES.STUDENT} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <StudentLessonProgress studentId={student.id} group={group} lessons={lessons} coinEntries={coinEntries} />
        </div>
        <StudentAttendanceSummary studentId={student.id} attendance={attendance} />
      </div>

      <StudentCharts studentId={student.id} coinEntries={coinEntries} lessons={lessons} attendance={attendance} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardContent className="p-5">
            <h3 className="mb-4 text-base font-semibold text-fg">Tarix</h3>
            <StudentTimeline studentId={student.id} transactions={transactions} coinEntries={coinEntries} gifts={gifts} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardContent className="p-5">
            <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-fg">
              <GiftIconLucide className="size-4 text-coin" /> Coin Market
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
                        <Button size="sm" className="w-full">
                          Buyurtma berish
                        </Button>
                      }
                    />
                  ) : (
                    <Button size="sm" variant="outline" className="w-full" disabled>
                      Yetarli emas
                    </Button>
                  )
                }
                if (!canManage) return null
                if (!affordable) {
                  return (
                    <Button size="sm" variant="outline" className="w-full" disabled>
                      Yetarli emas
                    </Button>
                  )
                }
                return (
                  <RedeemGiftDialog
                    student={student}
                    gift={gift}
                    trigger={
                      <Button size="sm" className="w-full">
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
