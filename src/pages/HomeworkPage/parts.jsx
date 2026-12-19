import { AlertTriangle, Bot, CheckCircle2, Clock, Coins, Loader2, XCircle } from 'lucide-react'
import { Badge } from '@/shared/ui/badge'
import { formatUzDayTime } from '@/shared/lib/date'
import { timeLeft } from '@/pages/HomeworkPage/time'

/** What the AI said: score, coins, feedback, and the warning when the work looked AI-written. */
export function Verdict({ sub, maxCoins }) {
  if (sub.status === 'checking') {
    return (
      <div>
        <Loader2 /> AI tekshirmoqda… odatda bir daqiqa ichida tayyor bo'ladi
      </div>
    )
  }
  if (sub.status === 'failed') {
    return (
      <div>
        <XCircle />
        <span>
          {sub.error?.includes('ulanmagan')
            ? "AI tekshiruvchi hali sozlanmagan. Ustozingizga ayting — sozlangach «Yakunlash» ni yana bosing yoki ustoz qayta tekshiradi."
            : "Tekshirib bo'lmadi. Qaytadan yuborishingiz mumkin yoki ustozingiz qayta tekshiradi."}
        </span>
      </div>
    )
  }
  return (
    <div>
      <div>
        <Badge variant="success">
          <CheckCircle2 /> {sub.score}/10
        </Badge>
        <Badge variant="coin">
          <Coins /> +{sub.coins} / {maxCoins} coin
        </Badge>
        {sub.teacherEdited && <Badge variant="secondary">Ustoz tekshirdi</Badge>}
      </div>
      {sub.penalized && (
        <div>
          <AlertTriangle />
          <span>
            <b>Ogohlantirish:</b> ish AI yordamida bajarilganga o'xshaydi, shuning uchun coin kamaytirildi.
            {sub.aiReason ? ` ${sub.aiReason}` : ''} Keyingi vazifalarni o'zingiz bajaring.
          </span>
        </div>
      )}
      {sub.capped && !sub.penalized && (
        <p>Bu dars uchun uy vazifasi coinining bir qismini ustoz avval bergan.</p>
      )}
      {sub.feedback && (
        <div>
          <Bot />
          <p>{sub.feedback}</p>
        </div>
      )}
    </div>
  )
}

/** Title, deadline, coins and the task text of a homework. */
export function HomeworkHeader({ homework, now }) {
  const left = timeLeft(homework.dueAt, now)
  return (
    <>
      <div>
        <div>
          <h3>{homework.title}</h3>
          <p>
            <Clock /> Muddat: {formatUzDayTime(homework.dueAt)}
            {left && <span>· {left}</span>}
          </p>
        </div>
        <Badge variant="coin">
          <Coins />
          {homework.mode === 'code' && homework.exercises?.length ? `${homework.exercises.length} ta masala · ${homework.maxCoins} coin` : `${homework.maxCoins} coingacha`}
        </Badge>
      </div>
      {homework.task && <p>{homework.task}</p>}
    </>
  )
}
