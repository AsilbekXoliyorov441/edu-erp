import { useEffect, useState } from 'react'
import { lessonSessionRepo } from '@/shared/lib/storage/lessonSessionRepo'
import { toast } from 'sonner'
import { COIN_CATEGORY_LIST } from '@/shared/config/constants'
import { useLessonStore } from '@/entities/lesson/model/store'
import { watchPdpSync } from '@/features/pdp-sync/model'

const ATTENDED = new Set(['present', 'late'])

const nullScores = () => Object.fromEntries(COIN_CATEGORY_LIST.map((c) => [c.key, null]))
const QA_CATEGORY = COIN_CATEGORY_LIST.find((c) => c.input === 'cells')
/** In a group with AI-checked homework the AI gives these coins, not the teacher. */
const AI_CATEGORY = 'uy_vazifasi'

/** Nothing is pre-selected: `null` means "not graded yet", which is different from 0. */
function emptyDraft(students, saved) {
  const status = (id) => saved?.find((a) => a.studentId === id)?.status ?? null
  return {
    scores: Object.fromEntries(students.map((s) => [s.id, nullScores()])),
    attendance: Object.fromEntries(students.map((s) => [s.id, status(s.id)])),
    // Q&A cells each student has lit, e.g. { [studentId]: [2, 4] } — every lit cell is 1 coin.
    qaSlots: {},
    // Why an absent student missed the lesson; also written to PDP's "Sabab" field.
    reasons: {},
  }
}

/** A stored draft, with rows added for students who joined since (and none for those gone). */
function withStudents(draft, students) {
  if (!draft?.scores) return null
  const fresh = emptyDraft(students)
  for (const s of students) {
    if (draft.scores[s.id]) fresh.scores[s.id] = draft.scores[s.id]
    if (s.id in (draft.attendance ?? {})) fresh.attendance[s.id] = draft.attendance[s.id]
  }
  return { ...fresh, qaSlots: draft.qaSlots ?? {}, reasons: draft.reasons ?? {} }
}

/** Owns the in-progress lesson session draft. Two separate steps, so a lesson can't be closed
 * without coins by mistake: `saveAttendance()` creates the Lesson + Attendance (and queues the
 * PDP mirror), then `saveScores()` writes the coins onto that lesson (replacing, never doubling).
 * `existing` = { lessonId, attendance } reopens a lesson whose attendance is saved but coins are not. */
export function useLessonSession({ group, students, date, aiHomework = false, existing = null, persistKey = null }) {
  const stored = persistKey ? lessonSessionRepo.load(persistKey) : null
  // the column the AI fills (null when the teacher grades everything by hand)
  const locked = aiHomework ? AI_CATEGORY : null
  const pickedCategories = COIN_CATEGORY_LIST.filter((c) => c.input !== 'cells' && c.key !== locked)
  const maxScores = () => Object.fromEntries(COIN_CATEGORY_LIST.map((c) => [c.key, c.key === locked ? null : c.max]))
  const [draft, setDraft] = useState(() => withStudents(stored?.draft, students) ?? emptyDraft(students, existing?.attendance))
  // Last successfully saved draft (or the initial empty one) — what "Bekor qilish" restores.
  const [baseline, setBaseline] = useState(draft)
  const [savedOnce, setSavedOnce] = useState(false)
  const [saving, setSaving] = useState(false)
  // Set once attendance is saved: from then on only coins can be changed.
  const [lessonId, setLessonId] = useState(stored?.lessonId ?? existing?.lessonId ?? null)
  const [lessonNumber, setLessonNumber] = useState(stored?.lessonNumber ?? existing?.lessonNumber ?? null)

  // Keep the draft (and the saved-attendance lesson) so the session survives navigation.
  useEffect(() => {
    if (persistKey) lessonSessionRepo.save(persistKey, { draft, lessonId, lessonNumber })
  }, [persistKey, draft, lessonId, lessonNumber])

  const saveSession = useLessonStore((s) => s.saveSession)
  const saveScoresMutation = useLessonStore((s) => s.saveScores)
  const { scores, attendance } = draft

  const qaSlots = draft.qaSlots ?? {}

  const update = (fn) =>
    setDraft((prev) =>
      fn({
        scores: { ...prev.scores },
        attendance: { ...prev.attendance },
        qaSlots: { ...(prev.qaSlots ?? {}) },
        reasons: { ...(prev.reasons ?? {}) },
      }),
    )

  const fullSlots = () => Array.from({ length: QA_CATEGORY.max }, (_, i) => i + 1)

  /** Lit cells are the source of truth for Q&A; the score is just how many are lit. */
  const setQaSlots = (next, studentId, slots) => {
    next.qaSlots[studentId] = slots
    next.scores[studentId] = { ...next.scores[studentId], [QA_CATEGORY.key]: slots.length }
  }

  // Picking a score for a student with no attendance yet marks them present; absent students
  // can't receive scores at all.
  const setScore = (studentId, categoryKey, value) =>
    update((next) => {
      if (categoryKey === locked) return next
      if (next.attendance[studentId] === 'absent') return next
      if (!next.attendance[studentId]) next.attendance[studentId] = 'present'
      next.scores[studentId] = { ...next.scores[studentId], [categoryKey]: value }
      return next
    })

  // Marking a student absent also clears their coin scores — a student who wasn't in class
  // can't have earned homework/classwork/Q&A coins for this session.
  const setAttendance = (studentId, status) =>
    update((next) => {
      if (lessonId) return next
      next.attendance[studentId] = status
      if (status !== 'absent') delete next.reasons[studentId]
      if (status === 'absent') {
        next.scores[studentId] = nullScores()
        delete next.qaSlots[studentId]
      }
      return next
    })

  const setReason = (studentId, text) =>
    update((next) => {
      if (next.attendance[studentId] !== 'absent') return next
      next.reasons[studentId] = text
      return next
    })

  /** Q&A cell `n` on/off for a student — each lit cell is 1 coin, in any order. */
  const toggleQaSlot = (studentId, n) =>
    update((next) => {
      if (next.attendance[studentId] === 'absent') return next
      if (!next.attendance[studentId]) next.attendance[studentId] = 'present'
      const slots = next.qaSlots[studentId] ?? []
      setQaSlots(
        next,
        studentId,
        slots.includes(n) ? slots.filter((x) => x !== n) : [...slots, n].sort((x, y) => x - y),
      )
      return next
    })

  /** Row sparkles: max in every category; "late" is kept, anything else becomes "present". */
  const fillRowMax = (studentId) =>
    update((next) => {
      if (next.attendance[studentId] !== 'late') next.attendance[studentId] = 'present'
      next.scores[studentId] = maxScores()
      next.qaSlots[studentId] = fullSlots()
      return next
    })

  /** Column "Max": only students who attended get this category's max. */
  const fillColumnMax = (categoryKey) => {
    if (categoryKey === locked) return
    const max = COIN_CATEGORY_LIST.find((c) => c.key === categoryKey).max
    update((next) => {
      students.forEach((s) => {
        if (!ATTENDED.has(next.attendance[s.id])) return
        next.scores[s.id] = { ...next.scores[s.id], [categoryKey]: max }
        if (categoryKey === QA_CATEGORY.key) next.qaSlots[s.id] = fullSlots()
      })
      return next
    })
  }

  /** Lights the Q&A cells from the start-of-lesson quiz: one cell per correct answer, at
   * that question's number. A student who took the quiz is in class, so unmarked attendance
   * becomes "present"; a student marked absent is left alone. */
  const applyQuizResults = (results) =>
    update((next) => {
      results.forEach((r) => {
        if (!(r.studentId in next.attendance)) return
        if (next.attendance[r.studentId] === 'absent') return
        if (!next.attendance[r.studentId]) next.attendance[r.studentId] = 'present'
        setQaSlots(next, r.studentId, r.correctSlots.filter((n) => n <= QA_CATEGORY.max))
      })
      return next
    })

  const markAllPresent = () =>
    update((next) => {
      students.forEach((s) => {
        next.attendance[s.id] = 'present'
      })
      return next
    })

  /** Everyone except absent students gets full marks (unmarked attendance becomes "present"). */
  const fillAllMax = () =>
    update((next) => {
      students.forEach((s) => {
        if (next.attendance[s.id] === 'absent') return
        if (!next.attendance[s.id]) next.attendance[s.id] = 'present'
        next.scores[s.id] = maxScores()
        next.qaSlots[s.id] = fullSlots()
      })
      return next
    })

  /** Clears every score; attendance is kept. */
  const clearScores = () =>
    update((next) => {
      students.forEach((s) => {
        next.scores[s.id] = nullScores()
      })
      next.qaSlots = {}
      return next
    })

  const reset = () => setDraft(baseline)

  const getRowTotal = (studentId) => {
    if (!ATTENDED.has(attendance[studentId])) return 0
    return Object.values(scores[studentId] ?? {}).reduce((sum, v) => sum + (v ?? 0), 0)
  }

  /** Not graded = attendance unmarked, or attended with a picked-score category still `null`.
   * Cell categories (Savol-javob) start at 0 — a student who answered nothing is graded. */
  const isUngraded = (studentId) => {
    const status = attendance[studentId]
    if (!status) return true
    if (status === 'absent') return false
    return pickedCategories.some((c) => (scores[studentId]?.[c.key] ?? null) === null)
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline)

  const scoreListOf = (snapshot) => {
    const scoreList = []
    students.forEach((student) => {
      COIN_CATEGORY_LIST.forEach((category) => {
        if (category.key === locked) return
        const value = snapshot.scores[student.id]?.[category.key] ?? 0
        if (value <= 0) return
        scoreList.push({ studentId: student.id, category: category.key, value })
      })
    })
    return scoreList
  }

  const coinTotal = () => scoreListOf(draft).reduce((sum, s) => sum + s.value, 0)

  /** Step 1: attendance only — creates the lesson and mirrors it to PDP. */
  const saveAttendance = async () => {
    setSaving(true)
    const snapshot = draft
    const attendanceList = students.map((student) => {
      const status = snapshot.attendance[student.id] ?? 'present'
      const reason = status === 'absent' ? (snapshot.reasons?.[student.id] ?? '').trim() : ''
      return { studentId: student.id, status, ...(reason ? { reason } : {}) }
    })

    try {
      const result = await saveSession(group.id, [], attendanceList, date)
      setLessonId(result.lessonId)
      setLessonNumber(result.lessonNumber)
      setBaseline(snapshot)
      setSavedOnce(true)
      toast.success(`✅ ${result.lessonNumber}-dars davomati saqlandi. Endi coinlarni qo'ying.`)
      if (result.pdpQueued) watchPdpSync(result.lessonId)
      return result
    } finally {
      setSaving(false)
    }
  }

  /** Step 2: coins onto the saved lesson. */
  const saveScores = async () => {
    setSaving(true)
    const snapshot = draft
    try {
      const result = await saveScoresMutation(lessonId, scoreListOf(snapshot), locked)
      setBaseline(snapshot)
      setSavedOnce(true)
      toast.success(`✅ ${result.lessonNumber}-dars coinlari saqlandi — ${result.coinsGiven} coin, ${result.entriesCount} ta yozuv`)
      return result
    } finally {
      setSaving(false)
    }
  }

  return {
    locked,
    scores,
    attendance,
    setScore,
    setAttendance,
    reasons: draft.reasons ?? {},
    setReason,
    qaSlots,
    toggleQaSlot,
    applyQuizResults,
    fillRowMax,
    fillColumnMax,
    markAllPresent,
    fillAllMax,
    clearScores,
    reset,
    getRowTotal,
    isUngraded,
    dirty,
    savedOnce,
    lessonId,
    lessonNumber,
    coinTotal,
    saveAttendance,
    saveScores,
    saving,
  }
}
