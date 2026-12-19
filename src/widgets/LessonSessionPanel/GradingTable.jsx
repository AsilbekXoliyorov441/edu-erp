import { useId } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpToLine, Bot, Check, Clock, RotateCcw, Search, Sparkles, UserCheck, X } from 'lucide-react'
import { COIN_CATEGORY_LIST } from '@/shared/config/constants'
import { LESSON_MAX_COINS } from '@/shared/lib/stats/monthlyGoal'
import { cn } from '@/shared/lib/utils'

/** One grid shared by the header and every row, so columns line up exactly. */
const GRID =
  'grid grid-cols-[28px_minmax(200px,1fr)_136px_236px_236px_84px_44px] items-center gap-x-[12px]'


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
    <div className="flex flex-wrap items-center justify-between gap-[12px] border-b border-line px-[16px] py-[14px]">
      <div className="flex flex-wrap items-center gap-[10px]">
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            O'quvchini qidirish
          </label>
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 left-[12px] -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="O'quvchini qidirish"
            className="h-[40px] w-[230px] rounded-xl border border-line-strong bg-raised pr-[12px] pl-[36px] text-base text-fg outline-none placeholder:text-faint"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filtr"
          className="flex gap-[2px] rounded-xl border border-line bg-raised p-[3px]"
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
                className={cn(
                  'flex h-[34px] cursor-pointer items-center gap-[8px] rounded-lg pr-[10px] pl-[12px] text-sm font-semibold transition-colors',
                  active
                    ? 'bg-surface text-fg shadow-[0_1px_2px_rgba(15,23,42,.12)]'
                    : 'bg-transparent text-muted',
                )}
              >
                {item.label}
                <span
                  className={cn(
                    'flex h-[20px] min-w-[22px] items-center justify-center rounded-xl px-[6px] text-xs font-semibold',
                    active
                      ? 'bg-accent-soft text-accent'
                      : 'bg-line text-muted',
                  )}
                >
                  {counts[item.value]}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-[8px]">
        <button
          type="button"
          onClick={onAllPresent}
          className="flex h-[40px] cursor-pointer items-center gap-[8px] rounded-xl border border-line-strong bg-surface px-[14px] text-base font-semibold text-fg transition-colors hover:bg-raised"
        >
          <UserCheck size={16} strokeWidth={2.2} color="var(--ok)" aria-hidden="true" />
          Hammasi keldi
        </button>
        <button
          type="button"
          onClick={onAllMax}
          className="flex h-[40px] cursor-pointer items-center gap-[8px] rounded-xl bg-accent-soft px-[14px] text-base font-semibold text-accent"
        >
          <Sparkles size={16} aria-hidden="true" />
          Hammasiga maksimal
        </button>
        <button
          type="button"
          onClick={onClear}
          className="flex h-[40px] cursor-pointer items-center gap-[8px] rounded-xl bg-transparent px-[12px] text-base font-semibold text-muted transition-colors hover:bg-raised"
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
      className={cn(
        GRID,
        'h-[52px] border-b border-line bg-raised px-[16px] text-xs font-semibold text-muted',
      )}
    >
      <div role="columnheader">#</div>
      <div role="columnheader">O'quvchi</div>
      <div role="columnheader">Davomat</div>
      {COIN_CATEGORY_LIST.map((category) => (
        <div key={category.key} role="columnheader" className="flex items-center justify-between pr-[4px]">
          <div className="flex flex-col">
            <span className="text-fg">{category.label}</span>
            <span className="text-2xs font-medium text-faint">
              {category.key === locked ? 'AI tekshiradi' : category.input === 'cells' ? `har katak = 1 coin` : `0–${category.max} ball`}
            </span>
          </div>
          {category.key !== locked && (
          <button
            type="button"
            onClick={() => onColumnMax(category.key)}
            aria-label={`${category.label}: kelganlarga maksimal ball`}
            title={`${category.label}: kelganlarga maksimal ball`}
            className="flex h-[30px] cursor-pointer items-center gap-[4px] rounded-lg border border-line-strong bg-surface px-[8px] text-xs font-semibold text-accent transition-colors hover:bg-raised"
          >
            <ArrowUpToLine size={13} strokeWidth={2.4} aria-hidden="true" />
            Max
          </button>
          )}
        </div>
      ))}
      <div role="columnheader" className="text-right">
        Jami
      </div>
      <div role="columnheader">
        <span className="sr-only">Amallar</span>
      </div>
    </div>
  )
}

function ScoreSegment({ studentName, category, value, disabled, onChange }) {
  return (
    <div
      role="group"
      aria-label={`${studentName}: ${category.label}`}
      className={cn(
        'inline-flex gap-[2px] rounded-xl border border-line p-[3px]',
        disabled ? 'bg-raised' : 'bg-raised',
      )}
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
            className={cn(
              'flex h-[40px] w-[36px] items-center justify-center rounded-lg text-base transition-colors',
              disabled
                ? 'cursor-not-allowed bg-transparent font-semibold text-faint'
                : selected
                  ? 'cursor-pointer bg-accent font-semibold text-on-accent shadow-[0_1px_2px_rgba(15,23,42,.18)]'
                  : 'cursor-pointer bg-transparent font-semibold text-fg hover:bg-control',
            )}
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
      className={cn(
        'inline-flex gap-[4px] rounded-xl border border-line p-[3px]',
        disabled ? 'bg-raised' : 'bg-raised',
      )}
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
            className={cn(
              'flex h-[40px] w-[38px] items-center justify-center rounded-lg border text-base transition-colors',
              disabled
                ? 'cursor-not-allowed border-transparent bg-transparent font-semibold text-faint'
                : on
                  ? 'cursor-pointer border-accent bg-accent font-semibold text-on-accent shadow-[0_1px_2px_rgba(15,23,42,.18)]'
                  : 'cursor-pointer border-dashed border-line-strong bg-surface font-semibold text-faint opacity-70 hover:border-accent hover:text-accent hover:opacity-100',
            )}
          >
            {n}
          </motion.button>
        )
      })}
    </div>
  )
}

function TotalCell({ status, ungraded, total }) {
  const chip = 'inline-flex h-[26px] items-center whitespace-nowrap rounded-full px-[10px] text-xs font-semibold'
  if (status === 'absent') {
    return <span className={cn(chip, 'bg-danger-soft text-danger')}>Kelmadi</span>
  }
  if (ungraded) {
    return <span className={cn(chip, 'bg-warn-soft text-warn')}>kutilmoqda</span>
  }
  const full = total === LESSON_MAX_COINS
  return (
    <span
      className={cn(
        'inline-flex items-baseline rounded-xl px-[10px] py-[4px]',
        full && 'bg-accent-soft',
      )}
    >
      <span className={cn('text-lg font-semibold', full ? 'text-accent' : 'text-fg')}>
        {total}
      </span>
      <span
        className={cn('text-xs font-semibold', full ? 'text-accent' : 'text-muted')}
      >
        /{LESSON_MAX_COINS}
      </span>
    </span>
  )
}

function StudentRow({ index, student, status, scores, total, ungraded, goalPercent, isFirst, session }) {
  const isAbsent = status === 'absent'
  const name = student.fullName
  const goal = goalPercent === undefined ? null : goalColors(goalPercent)

  return (
    <div
      role="row"
      className={cn(
        GRID,
        'px-[16px] py-[10px]',
        !isFirst && 'border-t border-line',
        isAbsent ? 'bg-raised' : ungraded ? 'bg-warn-soft' : 'bg-surface',
      )}
    >
      <div role="cell" className="text-sm font-semibold text-faint">
        {index}
      </div>

      <div role="cell" className="flex min-w-0 items-center gap-[12px]">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-[38px] shrink-0 items-center justify-center rounded-full bg-person text-sm font-semibold text-on-person',
            isAbsent && 'opacity-50',
          )}
          
        >
          {name.trim().charAt(0).toUpperCase() || '?'}
        </span>
        <div className="flex min-w-0 flex-col gap-[5px]">
          <span className="truncate text-base font-semibold text-fg">{name}</span>
          {goal && (
            <div className="flex items-center gap-[8px] text-xs text-muted">
              <span className="shrink-0">Oylik maqsad</span>
              <span
                className="h-[6px] w-[56px] shrink-0 overflow-hidden rounded-xl bg-control"
                role="progressbar"
                aria-label={`${name}: oylik maqsad`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(goalPercent)}
              >
                <span
                  className="block h-full rounded-xl"
                  style={{ width: `${Math.min(100, goalPercent)}%`, backgroundColor: goal.fill }}
                />
              </span>
              <span className="font-semibold" style={{ color: goal.text }}>
                {Math.round(goalPercent)}%
              </span>
            </div>
          )}
        </div>
      </div>

      <div role="cell" className="flex gap-[4px]">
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
              className={cn(
                'flex size-[40px] cursor-pointer items-center justify-center rounded-xl border transition-colors',
                !selected &&
                  'border-line-strong bg-surface text-faint hover:bg-raised',
              )}
              style={selected ? { backgroundColor: option.color, borderColor: option.color, color: '#FFFFFF' } : undefined}
            >
              <option.icon size={18} strokeWidth={option.strokeWidth} aria-hidden="true" />
            </button>
          )
        })}
      </div>

      {isAbsent ? (
        <div role="cell" className="col-span-2 flex flex-col gap-[6px]">
          <input
            type="text"
            value={session.reasons[student.id] ?? ''}
            onChange={(e) => session.setReason(student.id, e.target.value)}
            maxLength={300}
            placeholder="Sabab (bo'sh qolsa: sababsiz)"
            aria-label={`${name}: kelmaganlik sababi`}
            className="h-[46px] w-full rounded-xl border border-line-strong bg-surface px-[14px] text-base text-fg placeholder:text-faint"
          />
          <select
            value=""
            onChange={(e) => e.target.value && session.setReason(student.id, e.target.value)}
            aria-label={`${name}: tayyor sabablar`}
            className="h-[38px] w-full cursor-pointer rounded-xl border border-line bg-raised px-[10px] text-sm text-muted"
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
                className="inline-flex h-[46px] items-center gap-[6px] rounded-xl border border-dashed border-line-strong px-[12px] text-sm font-semibold text-muted"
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

      <div role="cell" className="flex justify-end">
        <TotalCell status={status} ungraded={ungraded} total={total} />
      </div>

      <div role="cell">
        <button
          type="button"
          disabled={isAbsent}
          onClick={() => session.fillRowMax(student.id)}
          aria-label={`${name} — hammasiga maksimal ball`}
          title="Hammasiga maksimal"
          className={cn(
            'flex size-[40px] items-center justify-center rounded-xl border border-line bg-surface transition-colors',
            isAbsent
              ? 'cursor-not-allowed text-faint'
              : 'cursor-pointer text-accent hover:bg-raised',
          )}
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
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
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

      <div className="overflow-x-auto">
        <div role="table" aria-label="Dars baholash" className="min-w-[1130px]">
          <HeaderRow onColumnMax={session.fillColumnMax} locked={session.locked} />
          {rows.length === 0 ? (
            <div role="row">
              <div role="cell" className="px-[16px] py-[40px] text-center text-base text-muted">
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
