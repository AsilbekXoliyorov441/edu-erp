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


function Chip({ children }) {
  return (
    <span
    >
      {children}
    </span>
  )
}

function LessonCard({ group, stats, lessonNumber, monthIndex, date, onBack }) {
  return (
    <section>
      <div>
        <button
          type="button"
          onClick={onBack}
          aria-label="Orqaga"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <div>
            <h2>{group.name}</h2>
            <EditGroupDialog
              group={group}
              trigger={
                <button
                  type="button"
                  aria-label="Guruhni tahrirlash"
                >
                  <Pencil size={16} />
                </button>
              }
            />
          </div>
          <div>
            {formatGroupSchedule(group) && (
              <Chip>
                <Clock size={14} strokeWidth={2.2} aria-hidden="true" />
                {formatGroupSchedule(group)}
              </Chip>
            )}
            <Chip>{stats.studentCount} o'quvchi</Chip>
            <Chip>{stats.lessonCount} dars o'tildi</Chip>
            <Chip>
              <Coins size={14} strokeWidth={2.2} aria-hidden="true" />
              {stats.avgCoins} o'rtacha coin
            </Chip>
          </div>
        </div>
      </div>

      {/* Only a new lesson can be graded here (the save API creates lessons, it can't edit
          past ones), so there is no previous/next lesson to jump to. */}
      <div>
        <button type="button" disabled aria-label="Oldingi dars">
          <ChevronLeft size={18} />
        </button>
        <div>
          <span>
            <Calendar size={18} aria-hidden="true" />
          </span>
          <div>
            <span>
              {lessonNumber}-dars · {getMonthLabel(monthIndex)}
            </span>
            <span>{formatUzLongDate(date)}</span>
          </div>
        </div>
        <button type="button" disabled aria-label="Keyingi dars">
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  )
}

function StatCard({ dot, icon, label, children }) {
  return (
    <div>
      <span>
        {icon ?? <span  style={{ backgroundColor: dot }} aria-hidden="true" />}
        {label}
      </span>
      {children}
    </div>
  )
}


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
    <section>
      <div>
        <div>
          <span>
            <ListChecks size={18} aria-hidden="true" />
          </span>
          <div>
            <p>
              Savol-javob testi
              {open ? (
                <span>LIVE</span>
              ) : (
                <span>Yopilgan</span>
              )}
            </p>
            <p>
              {quiz.title} · {doneCount}/{students.length} tugatdi · coinlar Savol-javob ustuniga o'zi tushadi · ⚠ = ekrandan chiqqan (ustiga olib boring: vaqtlari)
            </p>
          </div>
        </div>
        {open && (
          <button
            type="button"
            onClick={onClose}
          >
            <Square size={13} aria-hidden="true" /> Testni yopish
          </button>
        )}
      </div>
      <div>
        {students.map((s) => {
          const r = byStudent.get(s.id)
          let label = 'kutilmoqda'
          if (r?.status === 'done') {
            label = `${r.correctCount} coin`
          } else if (r) {
            label = `${r.answered}/${r.total}…`
          }
          return (
            <span key={s.id}>
              <span>{s.fullName}</span>
              <span>{label}</span>
              {r?.exits?.length > 0 && (
                <span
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
    <div>
      <LessonCard
        group={group}
        stats={stats}
        lessonNumber={session.lessonNumber ?? nextLessonNumber}
        monthIndex={session.lessonNumber ? getMonthFromLessonNumber(session.lessonNumber) : monthIndex}
        date={date}
        onBack={handleBack}
      />

      {quiz && <QuizLivePanel quiz={quiz} students={students} onClose={() => closeQuiz()} />}

      <div>
        <StatCard dot="var(--ok)" label="Keldi">
          <span>{presentCount}</span>
        </StatCard>
        <StatCard dot="var(--warn)" label="Kechikdi">
          <span>{lateCount}</span>
        </StatCard>
        <StatCard dot="var(--danger)" label="Kelmadi">
          <span>{absentCount}</span>
        </StatCard>
        <StatCard dot="var(--accent)" label="Baholandi">
          <span>
            {gradedCount}
            <span> / {total}</span>
          </span>
          <span
            role="progressbar"
            aria-label="Baholandi"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={gradedCount}
          >
            <span
              style={{ width: `${total ? (gradedCount / total) * 100 : 0}%` }}
            />
          </span>
        </StatCard>
        <StatCard
          icon={<Coins size={14} strokeWidth={2.4} color="var(--warn)" aria-hidden="true" />}
          label="Bu dars uchun coin"
        >
          <span>{sessionTotal}</span>
          <span>o'rtacha {formatAverage(average)} / 10</span>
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

      <div>
        <div>
          <span>
            <Coins size={18} strokeWidth={2.2} color="var(--warn)" aria-hidden="true" />
            Jami:
            <span>{sessionTotal} coin</span>
          </span>
          {status && (
            <>
              <span  aria-hidden="true" />
              <span
                style={{ color: status === 'dirty' ? 'var(--warn)' : 'var(--ok)' }}
                role="status"
              >
                <span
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
            >
              {ungradedCount} o'quvchi baholanmagan — ko'rsatish
            </button>
          )}
        </div>
        <div>
          <button
            type="button"
            onClick={session.reset}
          >
            Bekor qilish
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={session.saving || students.length === 0}
          >
            <Check size={17} strokeWidth={2.6} aria-hidden="true" />
            {coinStep ? (confirmZero ? "Coinsiz saqlash" : 'Coinlarni saqlash') : 'Davomatni saqlash'}
          </button>
        </div>
      </div>
    </div>
  )
}
