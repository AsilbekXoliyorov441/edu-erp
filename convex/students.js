import { query, mutation, internalQuery, internalMutation } from './_generated/server'
import { v, ConvexError } from 'convex/values'
import { refreshStudentStats } from './lib/studentStats'
import { getScope, getScopedStudents, maskGhost, requireGroupOwner, requireStudentOwner, requireSuperAdmin } from './lib/scoping'
import { resolveSession } from './lib/authz'

/** Never send secrets to the client — only whether a purchase PIN is set. */
function stripSecrets(student) {
  const rest = { ...student, hasPurchasePin: Boolean(student.purchasePinHash) }
  delete rest.passwordHash
  delete rest.passwordEnc
  delete rest.purchasePinHash
  delete rest.pinFailedAttempts
  delete rest.pinLockedUntil
  delete rest.avatarStorageId
  return rest
}

function stripCredentials(student) {
  const rest = stripSecrets(student)
  delete rest.login
  return rest
}

export const list = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const scope = await getScope(ctx, token)
    const students = await getScopedStudents(ctx, token)
    const viewer = scope.session.role === 'student' ? scope.session.userId : null
    return students.map((s) => stripCredentials(maskGhost(s, viewer)))
  },
})

/** Same as `list` but for the teacher's own roster view: includes `login` (never the
 * password hash) so the teacher can see who a login belongs to. */
export const listForTeacher = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const scope = await getScope(ctx, token)
    const students = await getScopedStudents(ctx, token)
    const viewer = scope.session.role === 'student' ? scope.session.userId : null
    return students.map((s) => stripSecrets(maskGhost(s, viewer)))
  },
})

export const getByLogin = internalQuery({
  args: { login: v.string() },
  handler: async (ctx, { login }) => {
    return await ctx.db
      .query('students')
      .withIndex('by_login', (q) => q.eq('login', login))
      .unique()
  },
})

export const listLogins = internalQuery({
  args: {},
  handler: async (ctx) => {
    const students = await ctx.db.query('students').collect()
    return students.map((s) => s.login)
  },
})

export const listIdsAndLogins = internalQuery({
  args: {},
  handler: async (ctx) => {
    const students = await ctx.db.query('students').collect()
    return students.map((s) => ({ id: s._id, login: s.login }))
  },
})

export const insertStudent = internalMutation({
  args: {
    groupId: v.id('groups'),
    fullName: v.string(),
    login: v.string(),
    passwordHash: v.string(),
  },
  handler: async (ctx, { groupId, fullName, login, passwordHash }) => {
    return await ctx.db.insert('students', {
      groupId,
      fullName,
      avatar: null,
      joinedAt: new Date().toISOString(),
      login,
      passwordHash,
      status: 'active',
    })
  },
})

/** Resets to the initial password (= login), so the stored encrypted copy no longer applies. */
export const updatePasswordHash = internalMutation({
  args: { id: v.id('students'), passwordHash: v.string() },
  handler: async (ctx, { id, passwordHash }) => {
    await ctx.db.patch(id, { passwordHash, passwordEnc: undefined, passwordChangedAt: undefined })
  },
})

// ---- Internal helpers for the password actions in `studentsActions.js` ----

/** The signed-in student's own credentials, for verifying the current password. */
export const getMyPasswordContext = internalQuery({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const session = await resolveSession(ctx, token)
    if (!session || session.role !== 'student') throw new ConvexError("Faqat o'quvchi parolini almashtira oladi")
    const student = await ctx.db.get(session.userId)
    if (!student || student.status !== 'active') throw new ConvexError("O'quvchi topilmadi")
    return { studentId: student._id, login: student.login, passwordHash: student.passwordHash }
  },
})

/** Saves a new password and signs the student out everywhere except `keepToken` (the device
 * that changed it). Without `keepToken` every session ends. */
export const savePassword = internalMutation({
  args: {
    studentId: v.id('students'),
    passwordHash: v.string(),
    passwordEnc: v.string(),
    keepToken: v.optional(v.string()),
  },
  handler: async (ctx, { studentId, passwordHash, passwordEnc, keepToken }) => {
    await ctx.db.patch(studentId, { passwordHash, passwordEnc, passwordChangedAt: Date.now() })
    const sessions = await ctx.db
      .query('sessions')
      .withIndex('by_user', (q) => q.eq('userId', studentId))
      .collect()
    let signedOut = 0
    for (const session of sessions) {
      if (session.token === keepToken) continue
      await ctx.db.delete(session._id)
      signedOut++
    }
    return { signedOut }
  },
})

/** Center admins only (director / edu_admin), and only for a student of their own center. */
export const getPasswordForAdmin = internalQuery({
  args: { token: v.string(), studentId: v.id('students') },
  handler: async (ctx, { token, studentId }) => {
    await requireSuperAdmin(ctx, token)
    await requireStudentOwner(ctx, token, studentId)
    const student = await ctx.db.get(studentId)
    return {
      login: student.login,
      passwordHash: student.passwordHash,
      passwordEnc: student.passwordEnc ?? null,
      passwordChangedAt: student.passwordChangedAt ?? null,
    }
  },
})

/** The student's teacher (or a center admin): who the student is, for setting a new password. */
export const getStudentForTeacher = internalQuery({
  args: { token: v.string(), studentId: v.id('students') },
  handler: async (ctx, { token, studentId }) => {
    await requireStudentOwner(ctx, token, studentId)
    const scope = await getScope(ctx, token)
    if (scope.session.role !== 'teacher') throw new ConvexError("O'qituvchi huquqi talab qilinadi")
    const student = await ctx.db.get(studentId)
    return { login: student.login }
  },
})

export const updateStatus = mutation({
  args: { token: v.string(), id: v.id('students'), status: v.union(v.literal('active'), v.literal('removed')) },
  handler: async (ctx, { token, id, status }) => {
    await requireStudentOwner(ctx, token, id)
    await ctx.db.patch(id, { status })
  },
})

/** Re-points every history row of `fromId` at `toId` and returns the net coin balance carried
 * over (given minus redeemed). Every one of these tables is keyed by `studentId` and has a
 * `by_student` index, so only the two students' own rows are ever touched. Nothing is
 * deleted — rows are moved, not rewritten. */
async function absorbStudentHistory(ctx, fromId, toId) {
  let carriedCoins = 0

  const transactions = await ctx.db
    .query('transactions')
    .withIndex('by_student', (q) => q.eq('studentId', fromId))
    .collect()
  for (const row of transactions) {
    carriedCoins += row.type === 'coin_given' ? row.amount : -row.amount
    await ctx.db.patch(row._id, { studentId: toId })
  }

  const byStudent = (q) => q.eq('studentId', fromId)
  const rest = [
    ...(await ctx.db.query('coinEntries').withIndex('by_student', byStudent).collect()),
    ...(await ctx.db.query('attendance').withIndex('by_student', byStudent).collect()),
    ...(await ctx.db.query('testAttempts').withIndex('by_student', byStudent).collect()),
    ...(await ctx.db.query('monthlyGoalResults').withIndex('by_student', byStudent).collect()),
  ]
  for (const row of rest) await ctx.db.patch(row._id, { studentId: toId })

  return carriedCoins
}

/** Moves students into another group at the end of a season ("o'quv mavsumi"). Coins ride
 * along on their own: `transactions` (the sole source of truth for a balance), `coinEntries`,
 * `attendance` and `testAttempts` are all keyed by `studentId`, never by group, so the move
 * itself is a single `groupId` patch and cannot change anyone's balance.
 *
 * `merges` carries the "the target group already has someone with this name" answers the
 * teacher gave in the UI. For each confirmed pair the duplicate's history is re-pointed at
 * the student being transferred — who keeps their own login — and the now-empty duplicate row
 * is marked `removed` with `mergedIntoId` set. Unconfirmed duplicates are simply left alone,
 * so both students end up side by side in the group with separate balances.
 *
 * This mutation only ever patches rows; it never deletes one. Every ownership and consistency
 * check runs before the first write, so a rejected student can't leave the batch half-applied
 * (Convex mutations are transactional, so a late throw would roll back anyway). */
export const transfer = mutation({
  args: {
    token: v.string(),
    targetGroupId: v.id('groups'),
    studentIds: v.array(v.id('students')),
    merges: v.optional(v.array(v.object({ studentId: v.id('students'), duplicateId: v.id('students') }))),
  },
  handler: async (ctx, { token, targetGroupId, studentIds, merges = [] }) => {
    if (studentIds.length === 0) throw new ConvexError("Ko'chirish uchun o'quvchi tanlanmagan")
    if (new Set(studentIds).size !== studentIds.length) throw new ConvexError("O'quvchilar ro'yxatida takror bor")

    // The caller must own both ends of the move: the target group, and every student's
    // current group. A regular teacher can therefore only shuffle within their own groups,
    // while a director/edu_admin can move across teachers inside their own center.
    await requireGroupOwner(ctx, token, targetGroupId)
    for (const studentId of studentIds) await requireStudentOwner(ctx, token, studentId)

    const studentIdSet = new Set(studentIds)
    const seenDuplicates = new Set()
    const duplicateByStudent = new Map()

    for (const { studentId, duplicateId } of merges) {
      if (studentId === duplicateId) throw new ConvexError("O'quvchini o'zi bilan birlashtirib bo'lmaydi")
      if (!studentIdSet.has(studentId)) throw new ConvexError("Birlashtirilayotgan o'quvchi ro'yxatda yo'q")
      if (duplicateByStudent.has(studentId)) throw new ConvexError("Bitta o'quvchi uchun ikkita juftlik berilgan")
      if (seenDuplicates.has(duplicateId)) throw new ConvexError("Bitta o'quvchi ikki marta birlashtirilmoqda")
      // A row can't be both moved and absorbed in the same batch.
      if (studentIdSet.has(duplicateId)) throw new ConvexError("Birlashtirilayotgan o'quvchi ham ko'chirilmoqda")

      const duplicate = await ctx.db.get(duplicateId)
      if (!duplicate) throw new ConvexError("Takrorlanuvchi o'quvchi topilmadi")
      if (duplicate.groupId !== targetGroupId) throw new ConvexError("Takrorlanuvchi o'quvchi tanlangan guruhda emas")
      await requireStudentOwner(ctx, token, duplicateId)

      seenDuplicates.add(duplicateId)
      duplicateByStudent.set(studentId, duplicateId)
    }

    let mergedCoins = 0
    for (const studentId of studentIds) {
      const duplicateId = duplicateByStudent.get(studentId)
      if (duplicateId) {
        mergedCoins += await absorbStudentHistory(ctx, duplicateId, studentId)
        await ctx.db.patch(duplicateId, { status: 'removed', mergedIntoId: studentId })
      }
      await ctx.db.patch(studentId, { groupId: targetGroupId })
    }
    await refreshStudentStats(ctx, [...studentIds, ...duplicateByStudent.values()])

    return { moved: studentIds.length, merged: duplicateByStudent.size, mergedCoins }
  },
})

async function requireSelfStudent(ctx, token) {
  const scope = await getScope(ctx, token)
  if (scope.platformAdmin || scope.session.role !== 'student') throw new ConvexError("Faqat o'quvchi o'z rasmini yuklay oladi")
  const student = await ctx.db.get(scope.session.userId)
  if (!student) throw new ConvexError("O'quvchi topilmadi")
  return student
}

/** Student: a short-lived URL to upload their own profile photo to. */
export const generateAvatarUploadUrl = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireSelfStudent(ctx, token)
    return await ctx.storage.generateUploadUrl()
  },
})

const MAX_AVATAR_BYTES = 2 * 1024 * 1024

/** Student: set the uploaded file as their profile photo, replacing (and deleting) the old one. */
export const setMyAvatar = mutation({
  args: { token: v.string(), storageId: v.id('_storage') },
  handler: async (ctx, { token, storageId }) => {
    const student = await requireSelfStudent(ctx, token)
    const meta = await ctx.db.system.get(storageId)
    if (!meta) throw new ConvexError('Rasm topilmadi')
    if (!meta.contentType?.startsWith('image/') || meta.size > MAX_AVATAR_BYTES) {
      await ctx.storage.delete(storageId)
      throw new ConvexError("Rasm 2 MB dan kichik bo'lishi kerak")
    }
    const url = await ctx.storage.getUrl(storageId)
    if (student.avatarStorageId && student.avatarStorageId !== storageId) await ctx.storage.delete(student.avatarStorageId)
    await ctx.db.patch(student._id, { avatar: url, avatarStorageId: storageId })
    return url
  },
})

export const removeMyAvatar = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const student = await requireSelfStudent(ctx, token)
    if (student.avatarStorageId) await ctx.storage.delete(student.avatarStorageId)
    await ctx.db.patch(student._id, { avatar: null, avatarStorageId: undefined })
  },
})

/** Hide a student from teachers and show them to other students under an alias:
 *   npx convex run students:setGhost '{"groupName":"P4","namePart":"sug","alias":"asilbek1"}' */
export const setGhost = internalMutation({
  args: { groupName: v.string(), namePart: v.string(), alias: v.string(), ghost: v.optional(v.boolean()) },
  handler: async (ctx, { groupName, namePart, alias, ghost }) => {
    const groups = (await ctx.db.query('groups').collect()).filter((g) => g.name.trim().toLowerCase() === groupName.toLowerCase())
    const hits = []
    for (const g of groups) {
      const rows = await ctx.db.query('students').withIndex('by_group', (q) => q.eq('groupId', g._id)).collect()
      hits.push(...rows.filter((s) => s.fullName.toLowerCase().includes(namePart.toLowerCase())))
    }
    if (hits.length !== 1) return { matched: hits.map((s) => s.fullName) }
    await ctx.db.patch(hits[0]._id, { ghost: ghost ?? true, ghostAlias: alias })
    return { updated: hits[0].fullName }
  },
})
