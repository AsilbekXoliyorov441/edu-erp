import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, CalendarCheck, Check, ListChecks, Play, Search, Timer } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'
import { Button } from '@/shared/ui/button'
import { getDayKey } from '@/shared/lib/stats/monthlyGoal'
import { formatDayKey } from '@/shared/lib/date'
import { LessonCalendar } from '@/features/give-coin/ui/LessonCalendar'
import { useTopics } from '@/entities/test/model/store'
import { LESSON_QUIZ } from '@/shared/config/constants'

/** Turns a `yyyy-MM-dd` day into a full ISO datetime — the day the teacher picked, combined
 * with the current time-of-day so entries within the same day still sort chronologically. */
function toIsoWithCurrentTime(dayKey) {
  const [year, month, day] = dayKey.split('-').map(Number)
  const now = new Date()
  return new Date(year, month - 1, day, now.getHours(), now.getMinutes(), now.getSeconds()).toISOString()
}

/** Today if it hasn't been graded yet, otherwise nothing — the teacher picks a day. */
function defaultDay(lessons) {
  const today = getDayKey()
  return lessons.some((l) => getDayKey(l.date) === today) ? null : today
}

const SECONDS_KEY = 'lessonQuiz.secondsPerQuestion'

/** The teacher's last pick, so the dialog opens on it next lesson. */
function savedSeconds() {
  try {
    const value = Number(localStorage.getItem(SECONDS_KEY))
    if (LESSON_QUIZ.SECONDS_OPTIONS.includes(value)) return value
  } catch {
    /* storage unavailable */
  }
  return LESSON_QUIZ.SECONDS_PER_QUESTION
}

function SecondsPicker({ onChange }) {
  return (
    <div>
      <p>
        <Timer /> Har bir savolga vaqt
      </p>
      <div>
        {LESSON_QUIZ.SECONDS_OPTIONS.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => onChange(sec)}
          >
            {sec}s
          </button>
        ))}
      </div>
    </div>
  )
}

/** Step 2: which topics the start-of-lesson Q&A is built from. Topics attached to this
 * group come first. */
function TopicPicker({ group, selected, onToggle }) {
  const { items } = useTopics()
  const [query, setQuery] = useState('')
  const topics = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    return items
      .filter((t) => t.questionCount > 0)
      .filter((t) => !needle || t.title.toLocaleLowerCase().includes(needle))
      .map((t) => ({ ...t, attached: t.groupIds?.includes(group.id) }))
      .sort((a, b) => Number(b.attached) - Number(a.attached))
  }, [items, query, group.id])

  return (
    <div>
      <div>
        <Search />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Mavzuni qidirish"
        />
      </div>
      <div>
        {topics.length === 0 && (
          <p>Savollari bor mavzu topilmadi.</p>
        )}
        {topics.map((t) => {
          const checked = selected.includes(t.id)
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onToggle(t.id)}
            >
              <span
              >
                {checked && <Check  strokeWidth={3} />}
              </span>
              <span>
                <span>{t.title}</span>
                <span>
                  {t.questionCount} savol{t.attached ? ' · guruhga biriktirilgan' : ''}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function StartLessonDialog({ group, onStart, disabled, lessons = [], autoOpen = false, onAutoOpened }) {
  const [open, setOpen] = useState(false)
  const [day, setDay] = useState(null)
  const [step, setStep] = useState('day')
  const [testIds, setTestIds] = useState([])
  const [seconds, setSeconds] = useState(savedSeconds)
  const [starting, setStarting] = useState(false)
  const gradedToday = lessons.some((l) => getDayKey(l.date) === getDayKey())

  const openDialog = (next) => {
    setOpen(next)
    if (next) {
      setDay(defaultDay(lessons))
      setStep('day')
      setTestIds([])
      setSeconds(savedSeconds())
    }
  }

  // Opened straight from the dashboard's "Boshlash" (`?boshlash=1`).
  useEffect(() => {
    if (autoOpen && !disabled) {
      // URL → state, once per `?boshlash=1` link from the dashboard.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      openDialog(true)
      onAutoOpened?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpen, disabled])

  const toggleTest = (id) => setTestIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const start = async (ids) => {
    if (!day) return
    setStarting(true)
    try {
      if (ids.length) {
        try {
          localStorage.setItem(SECONDS_KEY, String(seconds))
        } catch {
          /* storage unavailable */
        }
      }
      await onStart(toIsoWithCurrentTime(day), ids, seconds)
      setOpen(false)
    } catch {
      /* the caller already showed the error */
    } finally {
      setStarting(false)
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!day) return
    if (step === 'day') setStep('topics')
    else start(testIds)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={openDialog}
    >
      <DialogTrigger asChild>
        <Button disabled={disabled}>
          <Play /> Darsni boshlash
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          {step === 'day' ? (
            <>
              <DialogHeader>
                <DialogTitle>Darsni boshlash</DialogTitle>
                <DialogDescription>
                  Qaysi kunning darsini baholaysiz? Baholangan kunlarni qayta tanlab bo'lmaydi.
                </DialogDescription>
              </DialogHeader>
              <div>
                {gradedToday && !day && (
                  <p>
                    <CalendarCheck /> Bugungi dars allaqachon baholangan.
                  </p>
                )}
                <LessonCalendar group={group} lessons={lessons} selected={day} onSelect={setDay} />
              </div>
              <DialogFooter>
                <p>
                  {day ? (
                    <>
                      Tanlangan: <b>{formatDayKey(day)}</b>
                    </>
                  ) : (
                    'Kunni tanlang'
                  )}
                </p>
                <Button type="submit" disabled={!day}>
                  Keyingi
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>
                  <ListChecks /> Savol-javob testi
                </DialogTitle>
                <DialogDescription>
                  Qaysi mavzulardan tuzay? Har bir o'quvchiga {LESSON_QUIZ.QUESTION_COUNT} ta tasodifiy savol
                  tushadi, har biriga {seconds} soniya. Har bir to'g'ri javob — 1 coin.
                </DialogDescription>
              </DialogHeader>
              <div>
                <SecondsPicker value={seconds} onChange={setSeconds} />
                <TopicPicker group={group} selected={testIds} onToggle={toggleTest} />
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" size="sm"  onClick={() => setStep('day')}>
                  <ArrowLeft /> Orqaga
                </Button>
                <div>
                  <Button type="button" variant="outline" disabled={starting} onClick={() => start([])}>
                    Testsiz boshlash
                  </Button>
                  <Button type="submit" disabled={testIds.length === 0 || starting}>
                    <Play /> Boshlash
                  </Button>
                </div>
              </DialogFooter>
            </>
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}
