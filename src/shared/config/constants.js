export const ROLES = {
  PLATFORM_ADMIN: 'platform_admin',
  TEACHER: 'teacher',
  STUDENT: 'student',
}

/** Fine-grained role within a center (only meaningful when `ROLES.role === ROLES.TEACHER`). */
export const TENANT_ROLES = {
  DIRECTOR: 'director',
  EDU_ADMIN: 'edu_admin',
  TEACHER: 'teacher',
}

/** Fixed coin categories and their per-lesson max value — enforced across every coin input. */
export const COIN_CATEGORIES = {
  // `cells`: one cell per question (1…max); every lit cell is 1 coin, in any order.
  savol_javob: { key: 'savol_javob', label: 'Savol-javob', max: 5, input: 'cells' },
  uy_vazifasi: { key: 'uy_vazifasi', label: 'Uy vazifasi', max: 5 },
  /** No longer graded — kept only so lessons graded before the change still show their label. */
  sinf_ishi: { key: 'sinf_ishi', label: 'Sinf ishi', max: 2, retired: true },
}

/** Categories graded today (retired ones excluded) — the grading table, validation and the
 * per-lesson maximum all come from this list. */
export const COIN_CATEGORY_LIST = Object.values(COIN_CATEGORIES).filter((c) => !c.retired)

export const LESSONS_PER_MONTH = 12

/** How many so'm one coin is worth — used to turn coin totals into money figures on the
 * teacher finance dashboard. */
export const COIN_TO_SOM_RATE = 130

/** Product policy cap: the maximum so'm value one student can accumulate over the
 * 12-month program. Used on the superadmin dashboard to flag teachers/groups whose
 * average per-student value is approaching or exceeding this ceiling. */
export const MAX_STUDENT_VALUE_SOM = 330000

export const TRANSACTION_TYPES = {
  COIN_GIVEN: 'coin_given',
  GIFT_REDEEMED: 'gift_redeemed',
  /** Written by the monthly-goal cron when a student closes a month below the goal — the
   * coins earned that month "burn" (are subtracted from the balance). */
  COIN_BURNED: 'coin_burned',
}

/** Monthly coin goal ("oylik maqsad"): a student who collects at least `PERCENT`% of the
 * coins possible in a calendar month keeps all of them; at `HALF_PERCENT`% or above they keep
 * half of that month's coins; below `HALF_PERCENT`%, that month's coins burn
 * when the month closes. Months before `START_MONTH` are never evaluated, so coins collected
 * earlier are never affected. Months are calendar months in Tashkent time (UTC+5). */
export const MONTHLY_GOAL = {
  PERCENT: 70,
  HALF_PERCENT: 50,
  START_MONTH: '2026-10',
  TZ_OFFSET_HOURS: 5,
  /** A month is closed only on day `CLOSE_GRACE_DAYS + 1` of the next month, so lessons
   * teachers enter late (backdated) still count toward the month they belong to. */
  CLOSE_GRACE_DAYS: 3,
}

export const STUDENT_STATUS = {
  ACTIVE: 'active',
  REMOVED: 'removed',
}

/** Shaharcha (the 3D town game) is switched off for now: no way in, and the server refuses
 * every town action. Flip to true to bring it back — nothing was deleted. */
export const TOWN_ENABLED = false

export const ROUTES = {
  LOGIN: '/login',
  DASHBOARD: '/',
  PLATFORM_ADMIN: '/platforma',
  GROUPS: '/guruhlar',
  GROUP_DETAIL: '/guruhlar/:groupId',
  groupDetail: (id) => `/guruhlar/${id}`,
  STUDENT_PROFILE: '/oquvchi/:studentId',
  studentProfile: (id) => `/oquvchi/${id}`,
  COIN_MARKET: '/coin-market',
  ORDERS: '/buyurtmalar',
  INSURANCE: '/sugurta',
  LEADERBOARD: '/reyting',
  SETTINGS: '/sozlamalar',
  TEACHERS_DASHBOARD: '/teachers-dashboard',
  TEACHERS_MANAGEMENT: '/ustozlar',
  GAMES: '/oyinlar',
  CHESS: '/shaxmat',
  TOWN: '/oyinlar/shaharcha',
  GAME: '/oyinlar/:gameId',
  game: (id) => `/oyinlar/${id}`,
  TESTS: '/testlar',
  TEST_DETAIL: '/testlar/:testId',
  testDetail: (id) => `/testlar/${id}`,
  TAKE_TEST: '/testlar/:testId/yechish',
  takeTest: (id) => `/testlar/${id}/yechish`,
  LESSON_QUIZ: '/dars-savol-javob',
  HOMEWORK: '/uy-vazifalari',
}

/** Homework that students hand in from their own account and AI checks. Coins go into the
 * lesson's "Uy vazifasi" category, so `MAX_COINS` equals that category's max and one lesson
 * still can't earn more homework coins than before. */
export const HOMEWORK = {
  MAX_COINS: 5,
  /** Coins kept when the work looks clearly written by AI (the rest is withheld). */
  AI_PENALTY_KEEP: 0.5,
  MAX_FILES: 5,
  MAX_FILE_BYTES: 10 * 1024 * 1024,
  MAX_TOTAL_BYTES: 15 * 1024 * 1024,
  MAX_TEXT: 20000,
  MAX_TASK: 4000,
  /** Times the server tries a check when Gemini is busy or down, before giving up. */
  MAX_CHECK_ATTEMPTS: 3,
  MAX_EXERCISES: 15,
  MAX_CODE: 20000,
  /** Code editor languages; `directions` picks the default for a group's course. */
  LANGUAGES: [
    { id: 'python', label: 'Python', directions: ['python', 'ai'] },
    { id: 'javascript', label: 'JavaScript', directions: [] },
    { id: 'html', label: 'HTML', directions: ['frontend'] },
    { id: 'css', label: 'CSS', directions: [] },
    { id: 'text', label: 'Oddiy matn', directions: ['cyber', 'other'] },
  ],
}

/** Default editor language for a group's course direction. */
export function homeworkLanguageFor(direction) {
  return HOMEWORK.LANGUAGES.find((l) => l.directions.includes(direction))?.id ?? 'python'
}

/** Start-of-lesson Q&A ("darsdagi savol-javob"): each student answers `QUESTION_COUNT`
 * random questions from the topics the teacher picked, `SECONDS_PER_QUESTION` each. One
 * coin per correct answer, so the count matches the Savol-javob category max. */
export const LESSON_QUIZ = {
  QUESTION_COUNT: 5,
  /** Default time per question; the teacher picks one of `SECONDS_OPTIONS` before the lesson. */
  SECONDS_PER_QUESTION: 20,
  SECONDS_OPTIONS: [10, 15, 20, 25],
  /** The 3-2-1 before the first question. */
  LEAD_IN_MS: 3000,
  /** How long the right/wrong result stays on screen before the next question. */
  FEEDBACK_MS: 1500,
  /** Extra time accepted after the countdown, for network latency. */
  GRACE_MS: 1500,
  /** A quiz the teacher forgot to close stops showing to students after this. */
  MAX_AGE_MS: 4 * 60 * 60 * 1000,
}

/** Live quiz games ("jonli o'yinlar"). Points per correct answer fall from `MAX_POINTS` to
 * `MIN_POINTS` the longer the student takes; every correct answer in a row adds
 * `STREAK_BONUS` more (capped at `MAX_STREAK_BONUS`). The last question counts double. */
/** Seconds per question of a quiz — its own choice, or the default for older quizzes. */
export function lessonQuizSeconds(quiz) {
  return quiz?.secondsPerQuestion ?? LESSON_QUIZ.SECONDS_PER_QUESTION
}

export const GAME_RULES = {
  MAX_POINTS: 1000,
  MIN_POINTS: 500,
  STREAK_BONUS: 100,
  MAX_STREAK_BONUS: 500,
  DURATIONS: [10, 20, 30, 45],
  DEFAULT_DURATION: 20,
  /** "3, 2, 1…" before every question. */
  LEAD_IN_SEC: 3,
  TEAM_COUNTS: [2, 3, 4],
}

export const GAME_TEAMS = [
  { name: "Ko'k jamoa", color: '#3b82f6' },
  { name: 'Qizil jamoa', color: '#ef4444' },
  { name: 'Yashil jamoa', color: '#22c55e' },
  { name: 'Sariq jamoa', color: '#f59e0b' },
]

/** Heroes a player picks when joining a live game — each one taken by at most one player per
 * game (while free ones remain). Emoji + gradient, so there are no image assets to ship. */
export const GAME_HEROES = [
  { id: 'lion', emoji: '🦁', name: 'Sher', from: '#f59e0b', to: '#ea580c' },
  { id: 'tiger', emoji: '🐯', name: "Yo'lbars", from: '#fb923c', to: '#dc2626' },
  { id: 'fox', emoji: '🦊', name: 'Tulki', from: '#f97316', to: '#b45309' },
  { id: 'wolf', emoji: '🐺', name: "Bo'ri", from: '#64748b', to: '#1e293b' },
  { id: 'panda', emoji: '🐼', name: 'Panda', from: '#a3a3a3', to: '#262626' },
  { id: 'unicorn', emoji: '🦄', name: 'Yagonashox', from: '#f0abfc', to: '#a855f7' },
  { id: 'dragon', emoji: '🐉', name: 'Ajdar', from: '#22c55e', to: '#047857' },
  { id: 'eagle', emoji: '🦅', name: 'Burgut', from: '#a16207', to: '#422006' },
  { id: 'owl', emoji: '🦉', name: "Boyo'g'li", from: '#a78bfa', to: '#5b21b6' },
  { id: 'shark', emoji: '🦈', name: 'Akula', from: '#38bdf8', to: '#1d4ed8' },
  { id: 'dino', emoji: '🦖', name: 'Dinozavr', from: '#84cc16', to: '#3f6212' },
  { id: 'octopus', emoji: '🐙', name: 'Sakkizoyoq', from: '#f472b6', to: '#be123c' },
  { id: 'robot', emoji: '🤖', name: 'Robot', from: '#94a3b8', to: '#3b82f6' },
  { id: 'ninja', emoji: '🥷', name: 'Ninja', from: '#475569', to: '#020617' },
  { id: 'wizard', emoji: '🧙', name: 'Sehrgar', from: '#818cf8', to: '#3730a3' },
  { id: 'rocket', emoji: '🚀', name: 'Raketa', from: '#60a5fa', to: '#7c3aed' },
]

/** Hero id meaning "my own profile photo" instead of an emoji hero. */
export const PHOTO_HERO_ID = 'photo'

/** Emoji reactions players can fire during a game. */
export const GAME_REACTIONS = ['👏', '🔥', '😂', '😮', '💪', '❤️', '🤯', '🎉']

/** Power-ups — each usable once per game. */
export const GAME_POWERUPS = [
  { id: 'fifty', label: '50/50', hint: "Ikkita noto'g'ri javobni olib tashlaydi" },
  { id: 'double', label: '2× ball', hint: "To'g'ri topsangiz ball ikki baravar" },
  { id: 'shield', label: 'Qalqon', hint: 'Xato qilsangiz ham seriya saqlanadi' },
]

/** Test subjects ("fan") — every topic in the "Testlar" bank belongs to one, so the bank
 * reads as clear sections. Order here = section order on the page. */
export const TEST_SUBJECTS = [
  { key: 'frontend', label: 'Frontend asoslari', short: 'FE', color: '#0F766E' },
  { key: 'html', label: 'HTML', short: 'HTML', color: '#E34F26' },
  { key: 'css', label: 'CSS', short: 'CSS', color: '#1572B6' },
  { key: 'html_css', label: 'HTML + CSS', short: 'H+C', color: '#7C3AED' },
  { key: 'javascript', label: 'JavaScript', short: 'JS', color: '#CA8A04' },
  { key: 'react', label: 'React', short: 'Re', color: '#0891B2' },
  { key: 'python', label: 'Python', short: 'Py', color: '#2563EB' },
  { key: 'other', label: 'Boshqa', short: '•••', color: '#64748B' },
]
export const TEST_SUBJECT_KEYS = TEST_SUBJECTS.map((s) => s.key)
