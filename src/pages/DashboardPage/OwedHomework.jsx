import { useNavigate } from 'react-router-dom'
import { BookOpenCheck, CircleCheck, Plus } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { cn } from '@/shared/lib/utils'
import { ROUTES } from '@/shared/config/constants'
import { useOwedHomeworks } from '@/entities/homework/model/store'
import { useNow } from '@/pages/HomeworkPage/time'
import { duration, rankOwed } from './rankOwed'

const LEVEL = [
  { label: 'Juda muhim', badge: 'bg-danger-soft text-danger', rank: 'bg-danger text-white' },
  { label: 'Muhim', badge: 'bg-warn-soft text-warn', rank: 'bg-warn-soft text-warn' },
  { label: 'Yangi dars', badge: 'bg-control text-muted', rank: 'bg-control text-muted' },
]

/** Top of the home page: the groups whose last lesson has no homework yet, by importance. */
export function OwedHomework() {
  const navigate = useNavigate()
  const now = useNow()
  const owed = useOwedHomeworks()
  if (!owed) return null
  const rows = rankOwed(owed, now)

  if (rows.length === 0) {
    return (
      <p className="flex items-center gap-2 rounded-2xl bg-ok-soft px-5 py-3 text-sm font-semibold text-ok">
        <CircleCheck className="size-4 shrink-0" aria-hidden="true" /> Uyga vazifa kutayotgan guruh yo'q
      </p>
    )
  }

  return (
    <section aria-label="Uyga vazifa berish kerak" className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
      <header className="flex items-center gap-3 px-5 pt-4 pb-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger">
          <BookOpenCheck className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-fg">Uyga vazifa berish kerak: {rows.length} ta guruh</h2>
          <p className="mt-0.5 text-xs text-faint">Eng muhimi tepada. Vazifa berilishi bilan guruh ro'yxatdan chiqadi.</p>
        </div>
      </header>
      <ol className="divide-y divide-line border-t border-line">
        {rows.map((r, i) => (
          <li key={r.groupId} className="flex items-center gap-3 px-5 py-3 max-sm:flex-wrap">
            <span className={cn('num flex size-7 shrink-0 items-center justify-center rounded-lg text-sm font-bold', LEVEL[r.level].rank)}>{i + 1}</span>
            <span className="min-w-0 grow basis-40">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-fg">{r.groupName}</span>
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', LEVEL[r.level].badge)}>{LEVEL[r.level].label}</span>
              </span>
              <span className="mt-0.5 block text-xs text-muted">
                {r.lessonNumber}-dars · {now >= r.endedAt ? `tugaganiga ${duration(now - r.endedAt)} bo'ldi` : 'hali tugamagan'} · keyingi darsgacha {duration(r.until - now)}
              </span>
            </span>
            <Button size="sm" variant={i === 0 ? 'default' : 'secondary'} className="shrink-0 max-sm:w-full" onClick={() => navigate(`${ROUTES.groupDetail(r.groupId)}?vazifa=1`)}>
              <Plus className="size-3.5" aria-hidden="true" /> Vazifa berish
            </Button>
          </li>
        ))}
      </ol>
    </section>
  )
}
