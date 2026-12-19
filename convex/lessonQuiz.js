import { query, mutation, internalMutation } from './_generated/server'
import { internal } from './_generated/api'
import { v, ConvexError } from 'convex/values'
import { getScope, requireGroupOwner, requireTestOwner } from './lib/scoping'
import { notify } from './lib/notify'
import { shuffledOptions, storedIndex } from './lib/optionOrder'
import { LESSON_QUIZ, STUDENT_STATUS, lessonQuizSeconds } from '../src/shared/config/constants'

const questionMs = (quiz) => lessonQuizSeconds(quiz) * 1000

function shuffle(list) {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/** A student's own questions: class-only ones first (never seen in the town or a
 * self-test), then ones they haven't answered in the town, then the rest — each group in
 * random order. Answers learned by heart while playing don't carry over to the grade. */
async function pickQuestions(ctx, questionIds, studentId) {
  const player = await ctx.db
    .query('townPlayers')
    .withIndex('by_user', (q) => q.eq('userId', studentId))
    .unique()
  const seen = new Set()
  if (player) {
    const rows = await ctx.db
      .query('townLearned')
      .withIndex('by_player', (q) => q.eq('playerId', player._id))
      .collect()
    rows.forEach((r) => seen.add(r.ref))
  }
  const questions = (await Promise.all(questionIds.map((id) => ctx.db.get(id)))).filter(Boolean)
  const tier = (q) => (q.examOnly ? 0 : seen.has(`q:${q._id}`) ? 2 : 1)
  return shuffle(questions)
    .sort((a, b) => tier(a) - tier(b))
    .slice(0, LESSON_QUIZ.QUESTION_COUNT)
    .map((q) => q._id)
}

function isOpen(quiz) {
  return quiz.status === 'active' && Date.now() - quiz.createdAt < LESSON_QUIZ.MAX_AGE_MS
}

async function requireQuizHost(ctx, token, quizId) {
  const quiz = await ctx.db.get(quizId)
  if (!quiz) throw new ConvexError('Savol-javob topilmadi')
  const session = await requireGroupOwner(ctx, token, quiz.groupId)
  return { quiz, session }
}

/** The calling student; must be in the quiz's group. */
async function requireQuizStudent(ctx, token, quiz) {
  const scope = await getScope(ctx, token)
  if (scope.platformAdmin || scope.session.role !== 'student') throw new ConvexError("Faqat o'quvchi qatnasha oladi")
  const student = await ctx.db.get(scope.session.userId)
  if (!student || student.groupId !== quiz.groupId) throw new ConvexError("Bu savol-javob sizning guruhingiz uchun emas")
  return student
}

async function findAttempt(ctx, quizId, studentId) {
  return await ctx.db
    .query('lessonQuizAttempts')
    .withIndex('by_quiz_student', (q) => q.eq('quizId', quizId).eq('studentId', studentId))
    .unique()
}

async function scheduleTimeout(ctx, quiz, attempt) {
  const delay = attempt.questionStartedAt - Date.now() + questionMs(quiz) + LESSON_QUIZ.GRACE_MS
  await ctx.scheduler.runAfter(Math.max(0, delay), internal.lessonQuiz.timeout, {
    attemptId: attempt._id,
    index: attempt.index,
  })
}

/** Records one answer (or a timeout with `selectedIndex` -1) and opens the next question. */
async function recordAnswer(ctx, quiz, attempt, selectedIndex, correct, extra = {}) {
  const answers = [...attempt.answers, { selectedIndex, correct, ...(extra.left ? { left: true } : {}) }]
  const index = attempt.index + 1
  const done = index >= attempt.questionIds.length
  const patch = {
    answers,
    index,
    correctCount: attempt.correctCount + (correct ? 1 : 0),
    questionStartedAt: Date.now() + LESSON_QUIZ.FEEDBACK_MS,
    ...(done ? { status: 'done', finishedAt: Date.now() } : {}),
    ...(extra.exits ? { exits: extra.exits } : {}),
  }
  await ctx.db.patch(attempt._id, patch)
  if (!done) await scheduleTimeout(ctx, quiz, { ...attempt, ...patch })
  return { correct, done, correctCount: patch.correctCount }
}

/** Teacher: opens the lesson's Q&A for a group from the chosen topics and notifies every
 * student. Any earlier open Q&A of the group is closed — one at a time per group. */
export const create = mutation({
  args: {
    token: v.string(),
    groupId: v.id('groups'),
    testIds: v.array(v.id('tests')),
    secondsPerQuestion: v.optional(v.number()),
  },
  handler: async (ctx, { token, groupId, testIds, secondsPerQuestion }) => {
    const session = await requireGroupOwner(ctx, token, groupId)
    if (testIds.length === 0) throw new ConvexError('Kamida bitta mavzu tanlang')
    const seconds = secondsPerQuestion ?? LESSON_QUIZ.SECONDS_PER_QUESTION
    if (!LESSON_QUIZ.SECONDS_OPTIONS.includes(seconds)) throw new ConvexError("Savol vaqti noto'g'ri")

    const titles = []
    const questionIds = []
    for (const testId of new Set(testIds)) {
      const { test } = await requireTestOwner(ctx, token, testId)
      titles.push(test.title)
      const questions = await ctx.db
        .query('testQuestions')
        .withIndex('by_test', (q) => q.eq('testId', testId))
        .collect()
      questionIds.push(...questions.map((q) => q._id))
    }
    if (questionIds.length === 0) throw new ConvexError("Tanlangan mavzularda hali savol yo'q")

    const previous = await ctx.db
      .query('lessonQuizzes')
      .withIndex('by_group', (q) => q.eq('groupId', groupId))
      .collect()
    for (const quiz of previous) {
      if (quiz.status === 'active') await ctx.db.patch(quiz._id, { status: 'closed', closedAt: Date.now() })
    }

    const title = titles.join(', ')
    const quizId = await ctx.db.insert('lessonQuizzes', {
      groupId,
      hostId: session.userId,
      testIds: [...new Set(testIds)],
      title,
      questionIds,
      secondsPerQuestion: seconds,
      status: 'active',
      createdAt: Date.now(),
    })

    const students = await ctx.db
      .query('students')
      .withIndex('by_group', (q) => q.eq('groupId', groupId))
      .collect()
    await notify(
      ctx,
      students.filter((s) => s.status === STUDENT_STATUS.ACTIVE).map((s) => s._id),
      {
        type: 'lesson_quiz',
        title: 'Darsdagi savol-javob boshlandi!',
        body: `${LESSON_QUIZ.QUESTION_COUNT} ta savol, har biriga ${seconds} soniya — ${title}`,
      },
    )
    return quizId
  },
})

/** Teacher: closes the Q&A (on save or cancel). Late answers are no longer accepted. */
export const close = mutation({
  args: { token: v.string(), quizId: v.id('lessonQuizzes'), lessonId: v.optional(v.id('lessons')) },
  handler: async (ctx, { token, quizId, lessonId }) => {
    const { quiz } = await requireQuizHost(ctx, token, quizId)
    await ctx.db.patch(quiz._id, {
      status: 'closed',
      closedAt: quiz.closedAt ?? Date.now(),
      ...(lessonId ? { lessonId } : {}),
    })
  },
})

/** Teacher: live per-student progress — drives the grading table's Savol-javob cells. */
export const getForTeacher = query({
  args: { token: v.string(), quizId: v.id('lessonQuizzes') },
  handler: async (ctx, { token, quizId }) => {
    const { quiz } = await requireQuizHost(ctx, token, quizId)
    const attempts = await ctx.db
      .query('lessonQuizAttempts')
      .withIndex('by_quiz', (q) => q.eq('quizId', quizId))
      .collect()
    return {
      id: quiz._id,
      title: quiz.title,
      status: quiz.status,
      createdAt: quiz.createdAt,
      results: attempts.map((a) => ({
        studentId: a.studentId,
        status: a.status,
        answered: a.answers.length,
        total: a.questionIds.length,
        correctCount: a.correctCount,
        // 1-based numbers of the questions answered correctly → the lit Q&A cells.
        correctSlots: a.answers.flatMap((ans, i) => (ans.correct ? [i + 1] : [])),
        exits: (a.exits ?? []).map((e) => ({ question: e.index + 1, at: e.at, backAt: e.backAt ?? null, penalized: e.penalized })),
      })),
    }
  },
})

/** Student: the open Q&A of their group and how far they got — drives the banner. */
export const activeForMe = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const scope = await getScope(ctx, token)
    if (scope.platformAdmin || scope.session.role !== 'student') return null
    const student = await ctx.db.get(scope.session.userId)
    if (!student) return null
    const quizzes = await ctx.db
      .query('lessonQuizzes')
      .withIndex('by_group', (q) => q.eq('groupId', student.groupId))
      .order('desc')
      .take(5)
    const quiz = quizzes.find(isOpen)
    if (!quiz) return null
    const attempt = await findAttempt(ctx, quiz._id, student._id)
    return {
      id: quiz._id,
      title: quiz.title,
      secondsPerQuestion: lessonQuizSeconds(quiz),
      myStatus: attempt?.status ?? 'new',
      correctCount: attempt?.correctCount ?? 0,
    }
  },
})

/** Student: the full state of their own run — the open question never includes its answer. */
export const getMine = query({
  args: { token: v.string(), quizId: v.id('lessonQuizzes'), desktop: v.optional(v.boolean()) },
  handler: async (ctx, { token, quizId, desktop }) => {
    const quiz = await ctx.db.get(quizId)
    if (!quiz) return null
    const student = await requireQuizStudent(ctx, token, quiz)
    const attempt = await findAttempt(ctx, quizId, student._id)
    const base = {
      quizId,
      title: quiz.title,
      open: isOpen(quiz),
      secondsPerQuestion: lessonQuizSeconds(quiz),
      total: Math.min(LESSON_QUIZ.QUESTION_COUNT, quiz.questionIds.length),
    }
    if (!attempt) return { ...base, attempt: null }

    let question = null
    // A phone never gets the question text (an AI assistant reads the screen in one gesture).
    if (attempt.status === 'active' && desktop === true) {
      const q = await ctx.db.get(attempt.questionIds[attempt.index])
      if (q) {
        question = {
          id: q._id,
          text: q.text,
          isCode: !!q.isCode,
          imageUrl: q.imageStorageId ? await ctx.storage.getUrl(q.imageStorageId) : null,
          options: shuffledOptions(q.options, `${attempt._id}:${attempt.index}`),
        }
      }
    }
    return {
      ...base,
      total: attempt.questionIds.length,
      mobileBlocked: desktop !== true,
      attempt: {
        id: attempt._id,
        status: attempt.status,
        index: attempt.index,
        questionStartedAt: attempt.questionStartedAt,
        answers: attempt.answers,
        correctCount: attempt.correctCount,
        exits: (attempt.exits ?? []).map((e) => ({ question: e.index + 1, at: e.at, backAt: e.backAt ?? null, penalized: e.penalized })),
      },
      question,
    }
  },
})

/** Student: starts (or resumes) their run with their own random questions. */
export const start = mutation({
  args: { token: v.string(), quizId: v.id('lessonQuizzes'), desktop: v.optional(v.boolean()) },
  handler: async (ctx, { token, quizId, desktop }) => {
    if (desktop !== true) throw new ConvexError('Savol-javob faqat kompyuterda ochiladi. Telefonda ishlamaydi — kompyuter yoki noutbukdan kiring.')
    const quiz = await ctx.db.get(quizId)
    if (!quiz) throw new ConvexError('Savol-javob topilmadi')
    const student = await requireQuizStudent(ctx, token, quiz)
    const existing = await findAttempt(ctx, quizId, student._id)
    if (existing) return existing._id
    if (!isOpen(quiz)) throw new ConvexError('Savol-javob yakunlangan')

    const now = Date.now()
    const attemptId = await ctx.db.insert('lessonQuizAttempts', {
      quizId,
      studentId: student._id,
      questionIds: await pickQuestions(ctx, quiz.questionIds, student._id),
      index: 0,
      questionStartedAt: now + LESSON_QUIZ.LEAD_IN_MS,
      answers: [],
      correctCount: 0,
      status: 'active',
      startedAt: now,
    })
    await scheduleTimeout(ctx, quiz, await ctx.db.get(attemptId))
    return attemptId
  },
})

/** Student: answers the open question. Checked against the server clock — an answer after
 * the countdown (plus a small grace for the network) counts as wrong. */
export const answer = mutation({
  args: {
    token: v.string(),
    attemptId: v.id('lessonQuizAttempts'),
    index: v.number(),
    selectedIndex: v.number(),
  },
  handler: async (ctx, { token, attemptId, index, selectedIndex }) => {
    const attempt = await ctx.db.get(attemptId)
    if (!attempt) throw new ConvexError('Urinish topilmadi')
    const quiz = await ctx.db.get(attempt.quizId)
    const student = await requireQuizStudent(ctx, token, quiz)
    if (attempt.studentId !== student._id) throw new ConvexError("Bu sizning urinishingiz emas")
    if (attempt.status !== 'active' || attempt.index !== index) return { stale: true }
    if (!isOpen(quiz)) throw new ConvexError('Savol-javob yakunlangan')

    const elapsed = Date.now() - attempt.questionStartedAt
    if (elapsed < -LESSON_QUIZ.GRACE_MS) return { stale: true }
    const inTime = elapsed <= questionMs(quiz) + LESSON_QUIZ.GRACE_MS
    const question = await ctx.db.get(attempt.questionIds[index])
    // the options were shown shuffled — map the pick back to the stored order
    const picked = question ? storedIndex(selectedIndex, `${attempt._id}:${index}`, question.options.length) : -1
    const correct = inTime && picked >= 0 && question?.correctIndex === picked
    return await recordAnswer(ctx, quiz, attempt, inTime ? picked : -1, correct)
  },
})

/** Student's page lost the screen (`leave`) or got it back (`back`). Leaving while a
 * question is running ends it with 0 — the rule is shown before the start. Every exit is
 * logged with server time, so the teacher can show exactly when it happened. */
export const leftScreen = mutation({
  args: {
    token: v.string(),
    attemptId: v.id('lessonQuizAttempts'),
    index: v.number(),
    phase: v.union(v.literal('leave'), v.literal('back')),
  },
  handler: async (ctx, { token, attemptId, index, phase }) => {
    const attempt = await ctx.db.get(attemptId)
    if (!attempt) return
    const quiz = await ctx.db.get(attempt.quizId)
    const student = await requireQuizStudent(ctx, token, quiz)
    if (attempt.studentId !== student._id || attempt.status !== 'active') return
    const now = Date.now()
    const exits = [...(attempt.exits ?? [])]

    if (phase === 'back') {
      const last = exits.at(-1)
      if (last && !last.backAt) {
        exits[exits.length - 1] = { ...last, backAt: now }
        await ctx.db.patch(attemptId, { exits })
      }
      return
    }
    if (exits.length >= 50) return
    const running = attempt.index === index && now >= attempt.questionStartedAt && now <= attempt.questionStartedAt + questionMs(quiz) + LESSON_QUIZ.GRACE_MS
    exits.push({ index: attempt.index, at: now, penalized: running && isOpen(quiz) })
    if (running && isOpen(quiz)) {
      await recordAnswer(ctx, quiz, attempt, -2, false, { left: true, exits })
    } else {
      await ctx.db.patch(attemptId, { exits })
    }
  },
})

/** Time ran out on a question nobody answered (student left, lost connection, …). */
export const timeout = internalMutation({
  args: { attemptId: v.id('lessonQuizAttempts'), index: v.number() },
  handler: async (ctx, { attemptId, index }) => {
    const attempt = await ctx.db.get(attemptId)
    if (!attempt || attempt.status !== 'active' || attempt.index !== index) return
    await recordAnswer(ctx, await ctx.db.get(attempt.quizId), attempt, -1, false)
  },
})
