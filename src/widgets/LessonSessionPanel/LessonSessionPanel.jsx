import { getMonthFromLessonNumber } from '@/shared/lib/date'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ArrowLeft, Calendar, Check, ChevronLeft, ChevronRight, Clock, Coins, ListChecks, Pencil, Square } from 'lucide-react'
import { useLessonQuizActions, useLessonQuizResults } from '@/entities/lesson-quiz/model/store'
import { EditGroupDialog } from '@/features/edit-group/ui/EditGroupDialog'
import { useCurrentMonthGoal } from '@/entities/monthly-goal/model/store'
import { formatGroupSchedule } from '@/entities/group/model/options'
import { formatUzLongDate, getMonthLabel } from '@/shared/lib/date'
import { useLessonSession } from '@/features/give-coin/model/useLessonSession'
import { GradingTable } from '@/widgets/LessonSessionPanel/GradingTable'
import { cn } from '@/shared/lib/utils'

const NAV_BUTTON =
  'flex h-[52px] w-[44px] items-center justify-center rounded-xl border border-line bg-surface transition-colors'

function Chip({ className, children }) {
  return (
    <span
      className={cn(
        'inline-flex h-[28px] items-center gap-[6px] rounded-full bg-raised px-[10px] text-sm font-semibold text-fg',
        className,
      )}
    >
      {children}
    </span>
  )
}

function LessonCard({ group, stats, lessonNumber, monthIndex, date, onBack }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-[16px] rounded-xl border border-line bg-surface px-[20px] py-[18px]">
      <div className="flex items-center gap-[14px]">
        <button
          type="button"
          onClick={onBack}
          aria-label="Orqaga"
          className="flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface text-muted transition-colors hover:bg-raised"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex flex-col gap-[8px]">
          <div className="flex items-center gap-[4px]">
            <h2 className="text-[24px] leading-tight font-semibold tracking-[-0.01em] text-fg">{group.name}</h2>
            <EditGroupDialog
              group={group}
              trigger={
                <button
                  type="button"
                  aria-label="Guruhni tahrirlash"
                  className="flex size-[36px] cursor-pointer items-center justify-center rounded-lg bg-transparent text-muted transition-colors hover:bg-raised"
                >
                  <Pencil size={16} />
                </button>
              }
            />
          </div>
          <div className="flex flex-wrap gap-[6px]">
            {formatGroupSchedule(group) && (
              <Chip>
                <Clock size={14} strokeWidth={2.2} aria-hidden="true" />
                {formatGroupSchedule(group)}
              </Chip>
            )}
            <Chip>{stats.studentCount} o'quvchi</Chip>
            <Chip>{stats.lessonCount} dars o'tildi</Chip>
            <Chip className="bg-warn-soft text-warn">
              <Coins size={14} strokeWidth={2.2} aria-hidden="true" />
              {stats.avgCoins} o'rtacha coin
            </Chip>
          </div>
        </div>
      </div>

      {/* Only a new lesson can be graded here (the save API creates lessons, it can't edit
          past ones), so there is no previous/next lesson to jump to. */}
      <div className="flex items-center gap-[8px]">
        <button type="button" disabled aria-label="Oldingi dars" className={cn(NAV_BUTTON, 'text-faint')}>
          <ChevronLeft size={18} />
        </button>
        <div className="flex h-[52px] items-center gap-[12px] rounded-xl border border-line bg-canvas pr-[18px] pl-[14px]">
          <span className="flex size-[34px] items-center justify-center rounded-lg bg-accent-soft text-accent">
            <Calendar size={18} aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-[1px]">
            <span className="text-base leading-tight font-semibold text-fg">
              {lessonNumber}-dars · {getMonthLabel(monthIndex)}
            </span>
            <span className="text-xs leading-tight text-muted">{formatUzLongDate(date)}</span>
          </div>
        </div>
        <button type="button" disabled aria-label="Keyingi dars" className={cn(NAV_BUTTON, 'text-faint')}>
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  )
}

function StatCard({ dot, icon, label, children }) {
  return (
    <div className="flex flex-col gap-[6px] rounded-xl border border-line bg-surface px-[16px] py-[14px]">
      <span className="flex items-center gap-[8px] text-sm font-semibold text-muted">
        {icon ?? <span className="size-[8px] shrink-0 rounded-full" style={{ backgroundColor: dot }} aria-hidden="true" />}
        {label}
      </span>
      {children}
    </div>
  )
}

const STAT_VALUE = 'text-[26px] leading-[1.2] font-semibold text-fg'

function formatAverage(value) {
  return value.toFixed(1).replace('.', ',')
}

/** Live progress of the start-of-lesson Q&A: who finished, who is answering, who hasn't
 * opened it yet. Coins from it land in the Savol-javob cells by themselves. */
function QuizLivePanel({ quiz, students, onClose }) {
  const byStudent = new Map(quiz.results.map((r) => [r.studentId, r]))
  const doneCount = quiz.results.filter((r) => r.status === 'done').length
  const open = quiz.status === 'active'

  return (
    <section className="flex flex-col gap-[12px] rounded-xl border border-line bg-surface px-[18px] py-[14px]">
      <div className="flex flex-wrap items-center justify-between gap-[10px]">
        <div className="flex min-w-0 items-center gap-[10px]">
          <span className="flex size-[34px] shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
            <ListChecks size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-[8px] text-base font-semibold text-fg">
              Savol-javob testi
              {open ? (
                <span className="rounded-md bg-danger px-[6px] py-[1px] text-2xs font-semibold tracking-wider text-on-accent">LIVE</span>
              ) : (
                <span className="rounded-md bg-raised px-[6px] py-[1px] text-2xs font-semibold text-muted">Yopilgan</span>
              )}
            </p>
            <p className="truncate text-xs text-muted">
              {quiz.title} · {doneCount}/{students.length} tugatdi · coinlar Savol-javob ustuniga o'zi tushadi · ⚠ = ekrandan chiqqan (ustiga olib boring: vaqtlari)
            </p>
          </div>
        </div>
        {open && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-[36px] cursor-pointer items-center gap-[6px] rounded-xl border border-line-strong bg-surface px-[12px] text-sm font-semibold text-fg hover:bg-raised"
          >
            <Square size={13} aria-hidden="true" /> Testni yopish
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-[6px]">
        {students.map((s) => {
          const r = byStudent.get(s.id)
          let label = 'kutilmoqda'
          let tone = 'bg-raised text-muted'
          if (r?.status === 'done') {
            label = `${r.correctCount} coin`
            tone = 'bg-accent-soft text-accent'
          } else if (r) {
            label = `${r.answered}/${r.total}…`
            tone = 'bg-warn-soft text-warn'
          }
          return (
            <span key={s.id} className={cn('inline-flex items-center gap-[6px] rounded-full px-[10px] py-[4px] text-xs font-semibold', tone)}>
              <span className="max-w-[140px] truncate">{s.fullName}</span>
              <span className="font-semibold">{label}</span>
              {r?.exits?.length > 0 && (
                <span
                  className="rounded-full bg-danger px-[6px] text-on-accent"
                  title={r.exits
                    .map((e) => `${e.question}-savol · ${clock(e.at)}${e.backAt ? ` → ${clock(e.backAt)} (${Math.round((e.backAt - e.at) / 1000)} s)` : ''}${e.penalized ? ' · 0 ball' : ''}`)
                    .join('\n')}
                >
                  ⚠ {r.exits.length}
                </span>
              )}
            </span>
          )
        })}
      </div>
    </section>
  )
}

const clock = (ms) => new Date(ms).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })

export function LessonSessionPanel({ group, students, stats, nextLessonNumber, monthIndex, date, quizId, aiHomework = false, existing = null, persistKey = null, onDone, onCancel }) {
  const session = useLessonSession({ group, students, date, aiHomework, existing, persistKey })
  const quiz = useLessonQuizResults(quizId)
  const quizActions = useLessonQuizActions()

  // Push each student's quiz result into the grading draft whenever it changes — only the
  // changed students, so the teacher's own edits to everyone else stay put.
  const appliedRef = useRef(new Map())
  const { applyQuizResults } = session
  useEffect(() => {
    if (!quiz) return
    const changed = quiz.results.filter((r) => {
      const sig = r.correctSlots.join(',') + '|' + r.answered
      if (appliedRef.current.get(r.studentId) === sig) return false
      appliedRef.current.set(r.studentId, sig)
      return true
    })
    if (changed.length) applyQuizResults(changed)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz])

  const closeQuiz = (lessonId) => {
    if (quizId && quiz?.status !== 'closed') quizActions.close(quizId, lessonId).catch(() => {})
  }
  const monthlyGoal = useCurrentMonthGoal()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')

  const { attendance, getRowTotal, isUngraded } = session

  const total = students.length
  const presentCount = students.filter((s) => attendance[s.id] === 'present').length
  const lateCount = students.filter((s) => attendance[s.id] === 'late').length
  const absentCount = students.filter((s) => attendance[s.id] === 'absent').length
  const ungradedCount = students.filter((s) => isUngraded(s.id)).length
  const gradedCount = total - ungradedCount
  const sessionTotal = students.reduce((sum, s) => sum + getRowTotal(s.id), 0)
  const gradedAttendees = students.filter((s) => attendance[s.id] !== 'absent' && !isUngraded(s.id))
  const average = gradedAttendees.length
    ? gradedAttendees.reduce((sum, s) => sum + getRowTotal(s.id), 0) / gradedAttendees.length
    : 0

  const counts = { all: total, ungraded: ungradedCount, absent: absentCount }
  const needle = query.trim().toLocaleLowerCase()
  const rows = students
    .map((student, i) => ({ student, index: i + 1 }))
    .filter(({ student }) => {
      if (filter === 'ungraded' && !isUngraded(student.id)) return false
      if (filter === 'absent' && attendance[student.id] !== 'absent') return false
      return !needle || student.fullName.toLocaleLowerCase().includes(needle)
    })

  const showUngraded = () => {
    setFilter('ungraded')
    setQuery('')
  }

  const coinStep = Boolean(session.lessonId)
  // A zero-coin save needs a second click, so a lesson isn't closed without coins by mistake.
  const [confirmZero, setConfirmZero] = useState(false)

  const handleSave = async () => {
    if (coinStep && session.coinTotal() === 0 && !confirmZero) {
      setConfirmZero(true)
      toast.warning("Hech kimga coin qo'yilmagan. Shunday saqlash uchun yana bir marta bosing.")
      return
    }
    let result
    try {
      result = coinStep ? await session.saveScores() : await session.saveAttendance()
    } catch (err) {
      toast.error(err?.data ?? "Saqlab bo'lmadi. Qaytadan urinib ko'ring.")
      return
    }
    if (!coinStep) return
    closeQuiz(result?.lessonId)
    onDone()
  }

  const handleBack = () => {
    if (coinStep) toast.warning("Coinlar saqlanmadi — guruh sahifasidan keyin qo'yishingiz mumkin.")
    closeQuiz()
    onCancel()
  }

  const status = session.dirty ? 'dirty' : session.savedOnce || coinStep ? 'saved' : null

  return (
    <div className="flex flex-col gap-[16px] text-fg num">
      <LessonCard
        group={group}
        stats={stats}
        lessonNumber={session.lessonNumber ?? nextLessonNumber}
        monthIndex={session.lessonNumber ? getMonthFromLessonNumber(session.lessonNumber) : monthIndex}
        date={date}
        onBack={handleBack}
      />

      {quiz && <QuizLivePanel quiz={quiz} students={students} onClose={() => closeQuiz()} />}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-[12px]">
        <StatCard dot="var(--ok)" label="Keldi">
          <span className={STAT_VALUE}>{presentCount}</span>
        </StatCard>
        <StatCard dot="var(--warn)" label="Kechikdi">
          <span className={STAT_VALUE}>{lateCount}</span>
        </StatCard>
        <StatCard dot="var(--danger)" label="Kelmadi">
          <span className={STAT_VALUE}>{absentCount}</span>
        </StatCard>
        <StatCard dot="var(--accent)" label="Baholandi">
          <span className={STAT_VALUE}>
            {gradedCount}
            <span className="text-base font-semibold text-muted"> / {total}</span>
          </span>
          <span
            className="h-[6px] overflow-hidden rounded-xl bg-control"
            role="progressbar"
            aria-label="Baholandi"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={gradedCount}
          >
            <span
              className="block h-full rounded-xl bg-accent transition-[width]"
              style={{ width: `${total ? (gradedCount / total) * 100 : 0}%` }}
            />
          </span>
        </StatCard>
        <StatCard
          icon={<Coins size={14} strokeWidth={2.4} color="var(--warn)" aria-hidden="true" className="shrink-0" />}
          label="Bu dars uchun coin"
        >
          <span className={STAT_VALUE}>{sessionTotal}</span>
          <span className="text-xs text-muted">o'rtacha {formatAverage(average)} / 10</span>
        </StatCard>
      </div>

      <GradingTable
        rows={rows}
        query={query}
        onQueryChange={setQuery}
        filter={filter}
        onFilterChange={setFilter}
        counts={counts}
        session={session}
        goalProgress={monthlyGoal.active ? monthlyGoal.progress : null}
      />

      <div className="sticky bottom-20 z-[5] flex flex-wrap items-center justify-between gap-[12px] rounded-xl border border-line bg-surface py-[12px] pr-[12px] pl-[18px] shadow-[0_10px_30px_rgba(15,23,42,.10)] lg:bottom-[16px]">
        <div className="flex flex-wrap items-center gap-[14px] text-base text-muted">
          <span className="flex items-center gap-[8px]">
            <Coins size={18} strokeWidth={2.2} color="var(--warn)" aria-hidden="true" />
            Jami:
            <span className="text-lg font-semibold text-fg">{sessionTotal} coin</span>
          </span>
          {status && (
            <>
              <span className="h-[24px] w-px bg-line" aria-hidden="true" />
              <span
                className="flex items-center gap-[8px] font-semibold"
                style={{ color: status === 'dirty' ? 'var(--warn)' : 'var(--ok)' }}
                role="status"
              >
                <span
                  className="size-[8px] rounded-full"
                  style={{ backgroundColor: status === 'dirty' ? 'var(--warn)' : 'var(--ok)' }}
                  aria-hidden="true"
                />
                {status === 'dirty' ? "Saqlanmagan o'zgarishlar" : coinStep ? "Davomat saqlandi — coinlar kutilmoqda" : 'Saqlandi'}
              </span>
            </>
          )}
          {ungradedCount > 0 && (
            <button
              type="button"
              onClick={showUngraded}
              className="h-[36px] cursor-pointer rounded-lg bg-transparent font-semibold text-accent underline underline-offset-[3px]"
            >
              {ungradedCount} o'quvchi baholanmagan — ko'rsatish
            </button>
          )}
        </div>
        <div className="flex items-center gap-[8px]">
          <button
            type="button"
            onClick={session.reset}
            className="h-[44px] cursor-pointer rounded-xl border border-line-strong bg-surface px-[18px] text-base font-semibold text-fg transition-colors hover:bg-raised"
          >
            Bekor qilish
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={session.saving || students.length === 0}
            className="flex h-[44px] cursor-pointer items-center gap-[8px] rounded-xl bg-accent px-[22px] text-base font-semibold text-on-accent shadow-[0_1px_2px_rgba(15,23,42,.2)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Check size={17} strokeWidth={2.6} aria-hidden="true" />
            {coinStep ? (confirmZero ? "Coinsiz saqlash" : 'Coinlarni saqlash') : 'Davomatni saqlash'}
          </button>
        </div>
      </div>
    </div>
  )
}
