import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, CalendarClock, Flame, ShieldCheck, ShieldHalf } from 'lucide-react'
import { Card, CardContent } from '@/shared/ui/card'
import { GoalProgressBar } from '@/shared/ui/goal-progress'
import { useCurrentMonthGoal, useMonthlyGoalResults } from '@/entities/monthly-goal/model/store'
import { MONTHLY_GOAL, ROUTES } from '@/shared/config/constants'
import { LESSON_MAX_COINS, getDaysLeftInMonth, getGoalTone } from '@/shared/lib/stats/monthlyGoal'
import { formatMonthKey, getGoalMessage } from '@/widgets/MonthlyGoal/goalMessages'


/** Neutral status line for a teacher/admin looking at someone else's profile. */
function getStaffStatusText(progress) {
  if (!progress || progress.possible === 0) return "Bu oy hali dars bo'lmagan."
  if (progress.reached) return `Maqsadga yetgan — ${Math.round(progress.percent)}%. Bu oygi coinlari saqlanadi.`
  if (progress.goalUnreachable) {
    if (progress.halfReached) return `70% ga endi yeta olmaydi, lekin 50% ga yetgan — bu oygi coinlarining yarmi saqlanadi.`
    if (progress.halfUnreachable) return `Bu oy 50% ga ham yeta olmaydi — oy yopilganda bu oygi coinlari kuyadi.`
    return `70% ga endi yeta olmaydi. Yana ${progress.coinsToHalf} coin yig'sa, yarmi saqlanadi.`
  }
  return `Maqsadgacha yana ${progress.coinsToGoal} coin kerak, ${progress.remainingLessons} ta dars qoldi. O'tilgan darslardagi natijasi: ${Math.round(progress.pacePercent)}%.`
}

const OUTCOME = {
  full: {
    label: 'hammasi saqlanadi',
    icon: ShieldCheck,

  },
  half: {
    label: 'yarmi saqlanadi',
    icon: ShieldHalf,

  },
  none: {
    label: 'kuyadi',
    icon: Flame,

  },
}

function ProgressRing({ percent, earned, possible }) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(percent, 100))

  return (
    <div>
      <svg viewBox="0 0 128 128">
        <circle cx="64" cy="64" r={radius} strokeWidth="12" />
        <motion.circle
          cx="64"
          cy="64"
          r={radius}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - clamped / 100) }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </svg>
      <div>
        <span>{Math.round(percent)}%</span>
        <span>
          {earned} / {possible} coin
        </span>
      </div>
    </div>
  )
}

const ZONES = [
  { key: 'none', from: 0, to: MONTHLY_GOAL.HALF_PERCENT, label: 'Kuyadi' },
  { key: 'half', from: MONTHLY_GOAL.HALF_PERCENT, to: MONTHLY_GOAL.PERCENT, label: 'Yarmi' },
  { key: 'full', from: MONTHLY_GOAL.PERCENT, to: 100, label: 'Hammasi' },
]

/** Progress over the three outcome zones (burn / half kept / all kept), so where the student
 * stands — and how far the next zone is — reads at a glance. The fill itself stays brand blue;
 * the zone underneath carries the meaning. */
function GoalZoneBar({ progress }) {
  const clamped = Math.max(0, Math.min(progress.percent, 100))

  return (
    <div>
      <div>
        <div>
          {ZONES.map((z) => (
            <div key={z.key}  style={{ width: `${z.to - z.from}%` }} />
          ))}
        </div>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${clamped}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
        {ZONES.slice(1).map((z) => (
          <div key={z.key}  style={{ left: `${z.from}%` }} />
        ))}
      </div>
      <div>
        {ZONES.map((z) => (
          <div
            key={z.key}
            style={{ width: `${z.to - z.from}%` }}
          >
            {z.label}
            <span> • {z.key === 'none' ? `≤${z.to}%` : `${z.from}%+`}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function MiniStat({ label, value, hint }) {
  return (
    <div>
      <p>{label}</p>
      <p>{value}</p>
      <p>
        {hint}
      </p>
    </div>
  )
}

function PastResults({ studentId }) {
  const results = useMonthlyGoalResults()
    .filter((r) => r.studentId === studentId)
    .sort((a, b) => b.month.localeCompare(a.month))
    .slice(0, 6)

  if (results.length === 0) return null

  return (
    <div>
      <p>Oldingi oylar</p>
      <div>
        {results.map((r) => {
          const outcome = OUTCOME[r.reached ? 'full' : r.percent >= MONTHLY_GOAL.HALF_PERCENT ? 'half' : 'none']
          return (
            <div key={r.id}>
              <div>
                <span>{formatMonthKey(r.month)}</span>
                <span>
                  {Math.round(r.percent)}%
                </span>
              </div>
              <p>
                <outcome.icon />
                {r.reached ? 'Saqlandi' : `${r.burned} coin kuydi`}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** The student's progress toward this month's goal — full card for the profile page, or a
 * compact motivational banner (`compact`) for the student's landing page. `isSelf` switches
 * the copy between second person (the student) and neutral (teacher/admin viewing). */
export function MonthlyGoalCard({ studentId, isSelf = false, compact = false }) {
  const { monthKey, active, progress: progressMap } = useCurrentMonthGoal()
  if (!active) return null

  const progress = progressMap.get(studentId)
  const percent = progress?.percent ?? 0
  const tone = getGoalTone(percent)
  const daysLeft = getDaysLeftInMonth()
  const message = getGoalMessage(progress)
  const atRisk = progress && progress.possible > 0 && !progress.reached

  if (compact) {
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card>
          <CardContent>
            <div>
              <div>
                <div>
                  <p>{formatMonthKey(monthKey)} maqsadi</p>
                  <p>
                    {progress?.earned ?? 0} / {progress?.possible ?? 0} coin • {daysLeft} kun qoldi
                  </p>
                </div>
              </div>
              <span>
                {Math.round(percent)}%
              </span>
            </div>
            {progress && progress.possible > 0 ? (
              <GoalZoneBar progress={progress} />
            ) : (
              <GoalProgressBar percent={percent} tone={tone} />
            )}
            <div>
              <p>{message.text}</p>
              <Link
                to={ROUTES.studentProfile(studentId)}
              >
                Batafsil <ArrowRight />
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    )
  }

  if (!progress || progress.possible === 0) {
    return (
      <Card>
        <CardContent>
          <div>
            <h3>Oylik maqsad — {formatMonthKey(monthKey)}</h3>
            <p>{isSelf ? message.text : "Bu oy hali dars bo'lmagan."}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const outcome = OUTCOME[progress.reached ? 'full' : progress.halfReached ? 'half' : 'none']

  return (
    <Card>
      <CardContent>
        <div>
          <div>
            <div>
              <h3>Oylik maqsad — {formatMonthKey(monthKey)}</h3>
              <p>
                <CalendarClock />
                {progress.remainingLessons} ta dars • {daysLeft} kun qoldi
              </p>
            </div>
          </div>
          <span>
            <outcome.icon />
            Hozircha: {outcome.label}
          </span>
        </div>

        <div>
          <ProgressRing percent={percent} tone={tone} earned={progress.earned} possible={progress.possible} />

          <div>
            <GoalZoneBar progress={progress} />

            <div>
              <MiniStat label="Yig'ildi" value={progress.earned} hint={`${progress.totalLessons} dars × ${LESSON_MAX_COINS}`} />
              <MiniStat
                label="Yarmi uchun"
                value={progress.halfCoins}
                hint={progress.halfReached ? 'yetildi ✓' : `yana ${progress.coinsToHalf}`}
                done={progress.halfReached}
              />
              <MiniStat
                label="Hammasi uchun"
                value={progress.goalCoins}
                hint={progress.reached ? 'yetildi ✓' : `yana ${progress.coinsToGoal}`}
                done={progress.reached}
              />
            </div>
          </div>
        </div>

        <div>
          <p>{isSelf ? message.text : getStaffStatusText(progress)}</p>
          {atRisk && (
            <p>
              Oy shu natija bilan yopilsa: {progress.earned - progress.burnAmount} coin saqlanadi, {progress.burnAmount} coin
              kuyadi. Oldingi oylarning coinlariga ta'sir qilmaydi.
            </p>
          )}
        </div>

        <PastResults studentId={studentId} />
      </CardContent>
    </Card>
  )
}
