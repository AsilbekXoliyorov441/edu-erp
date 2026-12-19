import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from 'recharts'
import { BarChart3, Radar as RadarIcon } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/shared/ui/card'
import { ChartTooltip } from '@/shared/ui/chart-tooltip'
import { EmptyState } from '@/shared/ui/empty-state'
import { COIN_CATEGORY_LIST, MONTHLY_GOAL } from '@/shared/config/constants'
import { getWeeklyBreakdown, getCategoryBreakdown } from '@/shared/lib/stats'
import { LESSON_MAX_COINS, getStudentMonthlyHistory } from '@/shared/lib/stats/monthlyGoal'
import { formatMonthKey } from '@/shared/lib/date'
import { useGroupStore } from '@/entities/group/model/store'

function MonthTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const m = payload[0].payload
  return (
    <div>
      <p>{m.label}</p>
      <div>
        <p>
          <span>Yig'ildi</span>
          <span>
            {m.earned} / {m.possible} coin
          </span>
        </p>
        <p>
          <span>Darslar</span>
          <span>
            {m.totalLessons} ta × {LESSON_MAX_COINS}
          </span>
        </p>
        <p>
          <span>Natija</span>
          <span
          >
            {Math.round(m.percent)}% — {m.reached ? 'hammasi saqlanadi' : m.halfReached ? 'yarmi saqlanadi' : 'kuyadi'}
          </span>
        </p>
      </div>
    </div>
  )
}

export function StudentCharts({ studentId, coinEntries, lessons, attendance }) {
  const weekly = getWeeklyBreakdown(studentId, coinEntries).slice(-8)
  const groups = useGroupStore((s) => s.items)
  const monthly = getStudentMonthlyHistory(studentId, { lessons, attendance, coinEntries, groups }).map((m) => ({
    ...m,
    label: formatMonthKey(m.monthKey),
  }))
  const category = getCategoryBreakdown(studentId, coinEntries)
  const categoryData = COIN_CATEGORY_LIST.map((c) => ({ label: c.label, value: category[c.key] }))

  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>Oylik progress</CardTitle>
          <CardDescription>
            Kalendar oylari bo'yicha: yig'ilgan coin, oylik jami (haftasiga 3 dars × {LESSON_MAX_COINS}) va {MONTHLY_GOAL.PERCENT}% maqsad
          </CardDescription>
        </CardHeader>
        <CardContent>
          {monthly.length === 0 ? (
            <EmptyState icon={BarChart3} title="Ma'lumot yo'q" description="Hali dars yozuvlari mavjud emas." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barGap={4}>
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
                  width={36}
                />
                <Tooltip content={<MonthTooltip />} cursor={{ fill: 'var(--accent-soft)' }} />
                <Bar dataKey="possible" name="Oylik jami" fill="#e5e7eb" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="earned" name="Yig'ildi" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Line
                  dataKey="goalCoins"
                  name={`Maqsad (${MONTHLY_GOAL.PERCENT}%)`}
                  stroke="#ef4444"
                  strokeDasharray="5 4"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#ef4444', strokeWidth: 0 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Kategoriya profili</CardTitle>
          <CardDescription>Yo'nalishlar bo'yicha kuchli tomonlar</CardDescription>
        </CardHeader>
        <CardContent>
          {categoryData.every((c) => c.value === 0) ? (
            <EmptyState icon={RadarIcon} title="Ma'lumot yo'q" description="Hali baholanmagan." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={categoryData} outerRadius="72%">
                <PolarGrid stroke="var(--line)" />
                <PolarAngleAxis dataKey="label" tick={{ fill: 'var(--fg-muted)', fontSize: 11 }} />
                <Radar
                  dataKey="value"
                  name="Coinlar"
                  stroke="var(--brand)"
                  fill="var(--brand)"
                  fillOpacity={0.25}
                  strokeWidth={2}
                />
                <Tooltip content={<ChartTooltip formatter={(v) => `${v} coin`} />} />
              </RadarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Haftalik progress</CardTitle>
          <CardDescription>So'nggi haftalar bo'yicha faollik</CardDescription>
        </CardHeader>
        <CardContent>
          {weekly.length === 0 ? (
            <EmptyState icon={BarChart3} title="Ma'lumot yo'q" description="Hali haftalik ma'lumot mavjud emas." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--line)" />
                <XAxis
                  dataKey="week"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'var(--fg-muted)', fontSize: 10 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'var(--fg-muted)', fontSize: 11 }}
                  width={44}
                />
                <Tooltip content={<ChartTooltip formatter={(v) => `${v} coin`} />} cursor={{ fill: 'var(--accent-soft)' }} />
                <Bar dataKey="total" name="Coinlar" fill="var(--chart-2)" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
