import { useId } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpToLine, Bot, Check, Clock, RotateCcw, Search, Sparkles, UserCheck, X } from 'lucide-react'
import { COIN_CATEGORY_LIST } from '@/shared/config/constants'
import { LESSON_MAX_COINS } from '@/shared/lib/stats/monthlyGoal'

/** One grid shared by the header and every row, so columns line up exactly. */


const ATTENDANCE_OPTIONS = [
  { value: 'present', label: 'Keldi', icon: Check, strokeWidth: 2.6, color: 'var(--ok)' },
  { value: 'late', label: 'Kechikdi', icon: Clock, strokeWidth: 2.4, color: 'var(--warn)' },
  { value: 'absent', label: 'Kelmadi', icon: X, strokeWidth: 2.6, color: 'var(--danger)' },
]

const FILTERS = [
  { value: 'all', label: 'Hammasi' },
  { value: 'ungraded', label: 'Baholanmagan' },
  { value: 'absent', label: 'Kelmaganlar' },
]

/** The usual reasons, one tap instead of typing; the input above still takes anything. */
const ABSENCE_REASONS = [
  'Kasal ekan',
  'Ishi chiqib qolibdi',
  "Viloyatga ketibdi",
  "Vaqtincha to'xtatib turarkan",
  'Yozib qo\'ydim, hali javob qaytarmadi',
  "Qo'ng'iroq qildim, telefonni ko'tarmadi",
  'Oilaviy sabab',
  "To'y / marosimda",
  'Maktabda imtihon / tadbir',
  'Ota-onasi ruxsat bermadi',
  'Transport / yo\'l muammosi',
]

/** Monthly-goal bar colors: ≥80% on track, 60–79% close, below 60% at risk. */
function goalColors(percent) {
  if (percent >= 80) return { fill: 'var(--accent)', text: 'var(--accent)' }
  if (percent >= 60) return { fill: 'var(--warn)', text: 'var(--warn)' }
  return { fill: 'var(--danger)', text: 'var(--danger)' }
}

function Toolbar({ query, onQueryChange, filter, onFilterChange, counts, onAllPresent, onAllMax, onClear }) {
  const searchId = useId()

  return (
    <div>
      <div>
        <div>
          <label htmlFor={searchId}>
            O'quvchini qidirish
          </label>
          <Search
            size={16}
            aria-hidden="true"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="O'quvchini qidirish"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filtr"
        >
          {FILTERS.map((item) => {
            const active = filter === item.value
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onFilterChange(item.value)}
              >
                {item.label}
                <span
                >
                  {counts[item.value]}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <button
          type="button"
          onClick={onAllPresent}
        >
          <UserCheck size={16} strokeWidth={2.2} color="var(--ok)" aria-hidden="true" />
          Hammasi keldi
        </button>
        <button
          type="button"
          onClick={onAllMax}
        >
          <Sparkles size={16} aria-hidden="true" />
          Hammasiga maksimal
        </button>
        <button
          type="button"
          onClick={onClear}
        >
          <RotateCcw size={16} aria-hidden="true" />
          Ballarni tozalash
        </button>
      </div>
    </div>
  )
}

function HeaderRow({ onColumnMax, locked }) {
  return (
    <div
      role="row"
    >
      <div role="columnheader">#</div>
      <div role="columnheader">O'quvchi</div>
      <div role="columnheader">Davomat</div>
      {COIN_CATEGORY_LIST.map((category) => (
        <div key={category.key} role="columnheader">
          <div>
            <span>{category.label}</span>
            <span>
              {category.key === locked ? 'AI tekshiradi' : category.input === 'cells' ? `har katak = 1 coin` : `0–${category.max} ball`}
            </span>
          </div>
          {category.key !== locked && (
          <button
            type="button"
            onClick={() => onColumnMax(category.key)}
            aria-label={`${category.label}: kelganlarga maksimal ball`}
            title={`${category.label}: kelganlarga maksimal ball`}
          >
            <ArrowUpToLine size={13} strokeWidth={2.4} aria-hidden="true" />
            Max
          </button>
          )}
        </div>
      ))}
      <div role="columnheader">
        Jami
      </div>
      <div role="columnheader">
        <span>Amallar</span>
      </div>
    </div>
  )
}

function ScoreSegment({ studentName, category, value, disabled, onChange }) {
  return (
    <div
      role="group"
      aria-label={`${studentName}: ${category.label}`}
    >
      {Array.from({ length: category.max + 1 }, (_, n) => {
        const selected = value === n
        return (
          <button
            key={n}
            type="button"
            disabled={disabled}
            aria-pressed={selected}
            aria-label={`${studentName}: ${category.label} — ${n} ball`}
            onClick={() => onChange(n)}
          >
            {n}
          </button>
        )
      })}
    </div>
  )
}

/** Q&A grading: one cell per question (1…max). Tap any cell to light it — each lit cell is
 * 1 coin, so answering only question 4 lights only "4" and gives 1 coin. Tap again to undo. */
function ScoreCells({ studentName, category, slots, disabled, onToggle }) {
  return (
    <div
      role="group"
      aria-label={`${studentName}: ${category.label} — ${slots.length} coin`}
    >
      {Array.from({ length: category.max }, (_, i) => {
        const n = i + 1
        const on = slots.includes(n)
        return (
          <motion.button
            key={n}
            type="button"
            disabled={disabled}
            aria-pressed={on}
            aria-label={`${studentName}: ${n}-savol ${on ? '— javob berdi (bekor qilish)' : '— javob berdi deb belgilash'}`}
            title={on ? `${n}-savol: +1 coin (bosib bekor qiling)` : `${n}-savol: javob berdi`}
            onClick={() => onToggle(n)}
            whileTap={disabled ? undefined : { scale: 0.88 }}
          >
            {n}
          </motion.button>
        )
      })}
    </div>
  )
}

function TotalCell({ status, ungraded, total }) {
    if (status === 'absent') {
    return <span>Kelmadi</span>
  }
  if (ungraded) {
    return <span>kutilmoqda</span>
  }
    return (
    <span
    >
      <span>
        {total}
      </span>
      <span
      >
        /{LESSON_MAX_COINS}
      </span>
    </span>
  )
}

function StudentRow({ index, student, status, scores, total, ungraded, goalPercent, session }) {
  const isAbsent = status === 'absent'
  const name = student.fullName
  const goal = goalPercent === undefined ? null : goalColors(goalPercent)

  return (
    <div
      role="row"
    >
      <div role="cell">
        {index}
      </div>

      <div role="cell">
        <span
          aria-hidden="true"

        >
          {name.trim().charAt(0).toUpperCase() || '?'}
        </span>
        <div>
          <span>{name}</span>
          {goal && (
            <div>
              <span>Oylik maqsad</span>
              <span
                role="progressbar"
                aria-label={`${name}: oylik maqsad`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(goalPercent)}
              >
                <span
                  style={{ width: `${Math.min(100, goalPercent)}%`, backgroundColor: goal.fill }}
                />
              </span>
              <span  style={{ color: goal.text }}>
                {Math.round(goalPercent)}%
              </span>
            </div>
          )}
        </div>
      </div>

      <div role="cell">
        {ATTENDANCE_OPTIONS.map((option) => {
          const selected = status === option.value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              aria-label={`${name}: ${option.label}`}
              title={option.label}
              onClick={() => session.setAttendance(student.id, option.value)}
              style={selected ? { backgroundColor: option.color, borderColor: option.color, color: '#FFFFFF' } : undefined}
            >
              <option.icon size={18} strokeWidth={option.strokeWidth} aria-hidden="true" />
            </button>
          )
        })}
      </div>

      {isAbsent ? (
        <div role="cell">
          <input
            type="text"
            value={session.reasons[student.id] ?? ''}
            onChange={(e) => session.setReason(student.id, e.target.value)}
            maxLength={300}
            placeholder="Sabab (bo'sh qolsa: sababsiz)"
            aria-label={`${name}: kelmaganlik sababi`}
          />
          <select
            value=""
            onChange={(e) => e.target.value && session.setReason(student.id, e.target.value)}
            aria-label={`${name}: tayyor sabablar`}
          >
            <option value="">Tayyor sababni tanlang…</option>
            {ABSENCE_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      ) : (
        COIN_CATEGORY_LIST.map((category) => (
          <div key={category.key} role="cell">
            {category.key === session.locked ? (
              <span
                title="Bu guruhda uy vazifasini AI tekshiradi — coin o'quvchi topshirganda darhol tushadi. Tuzatish: Uy vazifalari bo'limida."
              >
                <Bot size={16} aria-hidden="true" /> AI qo'yadi
              </span>
            ) : category.input === 'cells' ? (
              <ScoreCells
                studentName={name}
                category={category}
                slots={session.qaSlots[student.id] ?? []}
                disabled={isAbsent}
                onToggle={(n) => session.toggleQaSlot(student.id, n)}
              />
            ) : (
              <ScoreSegment
                studentName={name}
                category={category}
                value={scores?.[category.key] ?? null}
                disabled={isAbsent}
                onChange={(value) => session.setScore(student.id, category.key, value)}
              />
            )}
          </div>
        ))
      )}

      <div role="cell">
        <TotalCell status={status} ungraded={ungraded} total={total} />
      </div>

      <div role="cell">
        <button
          type="button"
          disabled={isAbsent}
          onClick={() => session.fillRowMax(student.id)}
          aria-label={`${name} — hammasiga maksimal ball`}
          title="Hammasiga maksimal"
        >
          <Sparkles size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

/** Lesson grading board: toolbar + one row per student. `rows` are already filtered and carry
 * their original 1-based `index`, so numbering stays stable while filtering. */
export function GradingTable({ rows, query, onQueryChange, filter, onFilterChange, counts, session, goalProgress }) {
  return (
    <section>
      <Toolbar
        query={query}
        onQueryChange={onQueryChange}
        filter={filter}
        onFilterChange={onFilterChange}
        counts={counts}
        onAllPresent={session.markAllPresent}
        onAllMax={session.fillAllMax}
        onClear={session.clearScores}
      />

      <div>
        <div role="table" aria-label="Dars baholash">
          <HeaderRow onColumnMax={session.fillColumnMax} locked={session.locked} />
          {rows.length === 0 ? (
            <div role="row">
              <div role="cell">
                Hech kim topilmadi. Filtr yoki qidiruvni o'zgartirib ko'ring.
              </div>
            </div>
          ) : (
            rows.map(({ student, index }, i) => (
              <StudentRow
                key={student.id}
                index={index}
                student={student}
                status={session.attendance[student.id]}
                scores={session.scores[student.id]}
                total={session.getRowTotal(student.id)}
                ungraded={session.isUngraded(student.id)}
                goalPercent={goalProgress ? (goalProgress.get(student.id)?.percent ?? 0) : undefined}
                isFirst={i === 0}
                session={session}
              />
            ))
          )}
        </div>
      </div>
    </section>
  )
}
