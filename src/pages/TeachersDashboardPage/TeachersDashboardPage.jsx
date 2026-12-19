import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import {
  TrendingUp,
  TrendingDown,
  Scale,
  BarChart3,
  PieChart as PieChartIcon,
  LineChart as LineChartIcon,
  Users,
  Users2,
  GraduationCap,
  Coins,
  AlertTriangle,
} from 'lucide-react'
import { Stat } from '@/shared/ui/page'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { ChartTooltip } from '@/shared/ui/chart-tooltip'
import { ChartLegend } from '@/shared/ui/chart-legend'
import { EmptyState } from '@/shared/ui/empty-state'
import { Meter } from '@/shared/ui/meter'
import { AttendanceMeter } from '@/shared/ui/attendance-meter'
import { useAuthStore } from '@/entities/session/model/store'
import { useTransactionStore } from '@/entities/transaction/model/store'
import { useGroupStore } from '@/entities/group/model/store'
import { useStudentStore } from '@/entities/student/model/store'
import { useTeacherStore } from '@/entities/teacher/model/store'
import { useLessonStore } from '@/entities/lesson/model/store'
import { useAttendanceStore } from '@/entities/attendance/model/store'
import {
  getFinanceOverview,
  getFinanceTrend,
  getSuperAdminOverview,
  getTeacherComparison,
  getSuperAdminAttendanceOverview,
  getTeacherAttendanceComparison,
  getAtRiskStudents,
} from '@/shared/lib/stats'
import { COIN_TO_SOM_RATE, MAX_STUDENT_VALUE_SOM, ROUTES } from '@/shared/config/constants'

const GRANULARITY_OPTIONS = [
  { value: 'day', label: 'Kunlik' },
  { value: 'week', label: 'Haftalik' },
  { value: 'month', label: 'Oylik' },
]

const GIVEN_COLOR = 'var(--chart-1)'
const SPENT_COLOR = 'var(--chart-2)'

const somFormatter = (n) => `${Math.round(n).toLocaleString('uz-UZ')} so'm`
const formatCoin = (n) => `${Math.round(n).toLocaleString('uz-UZ')} coin`
const compactSomTick = (n) => (n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`)

function MoneyCard({ label, value, hint }) {
  return <Stat label={label} value={somFormatter(value)} note={hint} />
}

function AdminStatTile({ label, value }) {
  return <Stat label={label} value={value} />
}

const PERIOD_ROWS = [
  { key: 'today', label: 'Bugun' },
  { key: 'thisWeek', label: 'Bu hafta' },
  { key: 'thisMonth', label: 'Bu oy' },
  { key: 'total', label: 'Jami' },
]

export function TeachersDashboardPage() {
  const isSuperAdmin = useAuthStore((s) => s.isSuperAdmin)
  const centerCoinPrice = useAuthStore((s) => s.coinPriceSom)
  const coinRate = centerCoinPrice ?? COIN_TO_SOM_RATE
  const transactions = useTransactionStore((s) => s.items)
  const groups = useGroupStore((s) => s.items)
  const students = useStudentStore((s) => s.items)
  const teachers = useTeacherStore((s) => s.items)
  const lessons = useLessonStore((s) => s.items)
  const attendance = useAttendanceStore((s) => s.items)
  const finance = getFinanceOverview(transactions, coinRate)

  const adminOverview = isSuperAdmin
    ? getSuperAdminOverview({ teachers, groups, students, transactions }, coinRate, MAX_STUDENT_VALUE_SOM)
    : null
  const teacherComparison = isSuperAdmin
    ? getTeacherComparison({ teachers, groups, students, transactions }, coinRate, MAX_STUDENT_VALUE_SOM)
    : []
  const attendanceOverview = isSuperAdmin ? getSuperAdminAttendanceOverview({ students, attendance }) : null
  const teacherAttendance = isSuperAdmin ? getTeacherAttendanceComparison({ teachers, groups, lessons, attendance }) : []
  const teacherAttendanceById = new Map(teacherAttendance.map((t) => [t.teacherId, t]))
  const atRiskStudents = isSuperAdmin ? getAtRiskStudents({ students, groups, attendance }) : []

  const [granularity, setGranularity] = useState('day')
  const trendData = getFinanceTrend(transactions, coinRate, granularity)
  const hasTrendData = trendData.length > 0

  const periodChartData = PERIOD_ROWS.map((row) => ({
    label: row.label,
    given: finance.moneyGiven[row.key],
    spent: finance.moneySpent[row.key],
  }))
  const hasPeriodData = periodChartData.some((row) => row.given > 0 || row.spent > 0)

  const splitChartData = [
    { key: 'outstanding', label: 'Sarflanmagan (majburiyat)', value: finance.outstandingMoney, color: GIVEN_COLOR },
    { key: 'spent', label: "Sarflangan (sovg'aga)", value: finance.moneySpent.total, color: SPENT_COLOR },
  ]
  const hasSplitData = finance.moneyGiven.total > 0

  return (
    <div>
      <div>
        <p>Coinlarning pul qiymati va sovg'alarga sarflangan xarajatlar.</p>
        <Badge variant="coin">1 coin = {finance.rate} so'm</Badge>
      </div>

      {isSuperAdmin && adminOverview && (
        <Card>
          <CardHeader>
            <CardTitle>Superadmin — umumiy statistika
            </CardTitle>
            <CardDescription>Barcha ustozlar va guruhlar bo'yicha o'rtacha ko'rsatkichlar</CardDescription>
          </CardHeader>
          <CardContent>
            <div>
              <AdminStatTile icon={Users} label="Ustozlar" value={adminOverview.teacherCount} />
              <AdminStatTile icon={Users2} label="Guruhlar" value={adminOverview.groupCount} />
              <AdminStatTile icon={GraduationCap} label="Faol o'quvchilar" value={adminOverview.studentCount} />
              <AdminStatTile icon={Coins} label="O'rtacha coin/o'quvchi" value={`${Math.round(adminOverview.avgCoinsPerStudent)} coin`} />
            </div>

            <div>
              <div>
                <p>O'rtacha pul / o'quvchi</p>
                <p>{somFormatter(adminOverview.avgMoneyPerStudent)}</p>
              </div>
              <div>
                <Meter
                  percent={adminOverview.capUsagePercent}
                  label={`Limitdan foydalanish (maks. ${somFormatter(MAX_STUDENT_VALUE_SOM)}/o'quvchi)`}
                />
              </div>
              <div>
                <AttendanceMeter percent={attendanceOverview.attendanceRate} label="Umumiy davomat darajasi" />
              </div>
            </div>

            {teacherComparison.length > 0 && (
              <div>
                <table>
                  <thead>
                    <tr>
                      <th>Ustoz</th>
                      <th>Guruhlar</th>
                      <th>O'quvchilar</th>
                      <th>O'rtacha coin</th>
                      <th>O'rtacha pul</th>
                      <th>Limitdan</th>
                      <th>Davomat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teacherComparison.map((t) => (
                      <tr key={t.teacherId}>
                        <td>{t.fullName}</td>
                        <td>{t.groupCount}</td>
                        <td>{t.studentCount}</td>
                        <td>{Math.round(t.avgCoinsPerStudent)} coin</td>
                        <td>{somFormatter(t.avgMoneyPerStudent)}</td>
                        <td>
                          <Meter percent={t.capUsagePercent} />
                        </td>
                        <td>
                          <AttendanceMeter percent={teacherAttendanceById.get(t.teacherId)?.attendanceRate ?? null} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {atRiskStudents.length > 0 && (
              <div>
                <p>
                  <AlertTriangle /> E'tibor talab qiladi (davomat 70% dan past)
                </p>
                <div>
                  {atRiskStudents.map((s) => (
                    <Link
                      key={s.studentId}
                      to={ROUTES.studentProfile(s.studentId)}
                    >
                      <span>{s.fullName}</span>
                      <span>
                        {s.groupName}
                        <Badge variant="destructive">{Math.round(s.attendanceRate)}%</Badge>
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div>
        <MoneyCard
          index={0}
          icon={TrendingUp}
          label="Jami tarqatilgan qiymat"
          value={finance.moneyGiven.total}
          hint={formatCoin(finance.coinsGiven.total)}
        />
        <MoneyCard
          index={1}
          icon={TrendingDown}
          label="Jami sarflangan pul"
          value={finance.moneySpent.total}
          hint={`${formatCoin(finance.coinsRedeemed.total)} sovg'aga almashtirildi`}
        />
        <MoneyCard
          index={2}
          icon={Scale}
          label="Joriy majburiyat (hali sarflanmagan)"
          value={finance.outstandingMoney}
          hint="O'quvchilarda qolgan coinlar qiymati"
        />
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Coinlar dinamikasi
            </CardTitle>
            <CardDescription>Tarqatilgan qiymat va sarflangan pul vaqt bo'yicha</CardDescription>
          </div>
          <Select value={granularity} onValueChange={setGranularity}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GRANULARITY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {!hasTrendData ? (
            <EmptyState icon={LineChartIcon} title="Ma'lumot yo'q" description="Hali coin berilmagan yoki sovg'a almashtirilmagan." />
          ) : (
            <div>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
                    tickFormatter={compactSomTick}
                    width={40}
                  />
                  <Tooltip content={<ChartTooltip formatter={(v) => somFormatter(v)} />} cursor={{ stroke: 'var(--line)' }} />
                  <Line
                    type="monotone"
                    dataKey="given"
                    name="Tarqatilgan qiymat"
                    stroke={GIVEN_COLOR}
                    strokeWidth={2}
                    dot={{ r: 3, fill: GIVEN_COLOR, strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="spent"
                    name="Sarflangan pul"
                    stroke={SPENT_COLOR}
                    strokeWidth={2}
                    dot={{ r: 3, fill: SPENT_COLOR, strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
              <ChartLegend
                items={[
                  { label: 'Tarqatilgan qiymat', color: GIVEN_COLOR },
                  { label: 'Sarflangan pul', color: SPENT_COLOR },
                ]}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <div>
        <Card>
          <CardHeader>
            <CardTitle>Davrlar bo'yicha taqqoslash
            </CardTitle>
            <CardDescription>Tarqatilgan qiymat va sarflangan pul, davrlar kesimida</CardDescription>
          </CardHeader>
          <CardContent>
            {!hasPeriodData ? (
              <EmptyState icon={BarChart3} title="Ma'lumot yo'q" description="Hali coin berilmagan yoki sovg'a almashtirilmagan." />
            ) : (
              <div>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={periodChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--line)" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
                      tickFormatter={compactSomTick}
                      width={40}
                    />
                    <Tooltip content={<ChartTooltip formatter={(v) => somFormatter(v)} />} cursor={{ fill: 'var(--accent-soft)' }} />
                    <Bar dataKey="given" name="Tarqatilgan qiymat" fill={GIVEN_COLOR} radius={[6, 6, 0, 0]} maxBarSize={36} />
                    <Bar dataKey="spent" name="Sarflangan pul" fill={SPENT_COLOR} radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
                <ChartLegend
                  items={[
                    { label: 'Tarqatilgan qiymat', color: GIVEN_COLOR },
                    { label: 'Sarflangan pul', color: SPENT_COLOR },
                  ]}
                />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sarflangan va sarflanmagan nisbati
            </CardTitle>
            <CardDescription>Tarqatilgan qiymatning qancha qismi sovg'aga ketgani</CardDescription>
          </CardHeader>
          <CardContent>
            {!hasSplitData ? (
              <EmptyState icon={PieChartIcon} title="Ma'lumot yo'q" description="Hali o'quvchilarga coin berilmagan." />
            ) : (
              <div>
                <ResponsiveContainer width="100%" height="80%">
                  <PieChart>
                    <Pie
                      data={splitChartData}
                      dataKey="value"
                      nameKey="label"
                      innerRadius="58%"
                      outerRadius="88%"
                      paddingAngle={3}
                      cornerRadius={6}
                      stroke="var(--surface)"
                      strokeWidth={2}
                    >
                      {splitChartData.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip formatter={(v) => somFormatter(v)} />} />
                  </PieChart>
                </ResponsiveContainer>
                <ChartLegend
                  items={splitChartData.map((entry) => ({
                    label: `${entry.label} (${somFormatter(entry.value)})`,
                    color: entry.color,
                  }))}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Batafsil jadval</CardTitle>
          <CardDescription>Yuqoridagi grafiklarning aniq raqamlari</CardDescription>
        </CardHeader>
        <CardContent>
          <div>
            <table>
              <thead>
                <tr>
                  <th>Davr</th>
                  <th>Tarqatilgan coinlar qiymati</th>
                  <th>Sovg'aga sarflangan pul</th>
                </tr>
              </thead>
              <tbody>
                {PERIOD_ROWS.map((row) => (
                  <tr key={row.key}>
                    <td>{row.label}</td>
                    <td>
                      <p>{somFormatter(finance.moneyGiven[row.key])}</p>
                      <p>{formatCoin(finance.coinsGiven[row.key])}</p>
                    </td>
                    <td>
                      <p>{somFormatter(finance.moneySpent[row.key])}</p>
                      <p>{formatCoin(finance.coinsRedeemed[row.key])}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
