import { query, mutation, internalMutation } from './_generated/server'
import { internal } from './_generated/api'
import { v, ConvexError } from 'convex/values'
import { Chess } from 'chess.js'
import { getScope } from './lib/scoping'

/** Allowed time controls: [minutes, increment seconds]. */
const CONTROLS = [[1, 0], [3, 0], [3, 2], [5, 0], [10, 0], [15, 10]]

/** Time left for the side to move, right now. */
function clockOf(game, now) {
  const turn = new Chess(game.fen).turn()
  const key = turn === 'w' ? 'whiteMs' : 'blackMs'
  return { turn, key, left: game[key] - (now - game.turnStartedAt) }
}

/** Whether `color` still has anything that could ever mate. */
function canMate(fen, color) {
  const pieces = new Chess(fen).board().flat().filter((p) => p && p.color === color && p.type !== 'k')
  if (pieces.some((p) => p.type === 'p' || p.type === 'r' || p.type === 'q')) return true
  return pieces.length >= 2
}

/** End the game on time if the side to move has run out. Returns true when it did. */
async function flagIfOut(ctx, game, now) {
  if (game.status !== 'active' || !game.turnStartedAt) return false
  const { turn, key, left } = clockOf(game, now)
  if (left > 0) return false
  const winner = turn === 'w' ? 'b' : 'w'
  const result = canMate(game.fen, winner) ? winner : 'draw'
  await ctx.db.patch(game._id, { status: 'finished', result, reason: 'vaqt', [key]: 0, updatedAt: now, ...(await rate(ctx, game, result)) })
  return true
}

/** Fallback for when both players have closed the page: the scheduler checks the flag. */
async function scheduleFlag(ctx, gameId, ms, moveCount) {
  await ctx.scheduler.runAfter(Math.max(0, ms) + 1000, internal.chess.checkFlag, { gameId, moveCount })
}

export const checkFlag = internalMutation({
  args: { gameId: v.id('chessGames'), moveCount: v.number() },
  handler: async (ctx, { gameId, moveCount }) => {
    const game = await ctx.db.get(gameId)
    if (!game || game.moves.length !== moveCount) return
    await flagIfOut(ctx, game, Date.now())
  },
})

/** Either player (or a spectator) says the clock of the side to move hit zero; the server checks. */
export const claimTime = mutation({
  args: { token: v.string(), gameId: v.id('chessGames') },
  handler: async (ctx, { token, gameId }) => {
    const user = await me(ctx, token)
    const game = await getGame(ctx, gameId, user.centerId)
    await flagIfOut(ctx, game, Date.now())
  },
})

/** Guests play in their own open "center". Their tokens carry a prefix so they are never looked up
 * as app sessions. */
const PUBLIC_CENTER = 'public'
const GUEST_PREFIX = 'cg_'
const USERNAME_RE = /^[a-zA-Z0-9_.]{3,20}$/

async function guestOf(ctx, token) {
  if (!token?.startsWith(GUEST_PREFIX)) return null
  return await ctx.db.query('chessGuests').withIndex('by_token', (q) => q.eq('token', token)).first()
}

/** Who is calling: a student or a teacher of a center, or a public guest. Their login is their
 * name at the board. */
async function me(ctx, token) {
  if (token?.startsWith(GUEST_PREFIX)) {
    const g = await guestOf(ctx, token)
    if (!g) throw new ConvexError('Mehmon topilmadi, qaytadan kiring')
    return { id: `guest:${g._id}`, name: g.username, avatar: null, centerId: PUBLIC_CENTER }
  }
  const scope = await getScope(ctx, token)
  if (scope.platformAdmin || !scope.centerId) throw new ConvexError("Shaxmat faqat markaz a'zolari uchun")
  const user = await ctx.db.get(scope.session.userId)
  if (!user || (scope.session.role === 'student' && user.status !== 'active')) throw new ConvexError('Foydalanuvchi topilmadi')
  const name = scope.session.role === 'student' ? user.login : (user.username ?? user.fullName)
  return { id: String(user._id), name, avatar: user.avatar ?? null, centerId: String(scope.centerId) }
}


/** A hidden ("ghost") student's name as `viewerId` should see it: their own name to themself,
 * their alias to everyone else. Students and guests can be hidden; teachers pass through. */
function ghostNamer(ctx, viewerId) {
  const cache = new Map()
  return async (userId, name) => {
    if (!userId || userId === viewerId) return name
    if (!cache.has(userId)) {
      const guest = userId.startsWith('guest:')
      const id = await ctx.db.normalizeId(guest ? 'chessGuests' : 'students', guest ? userId.slice(6) : userId)
      const s = id ? await ctx.db.get(id) : null
      cache.set(userId, s?.ghost ? (s.ghostAlias ?? 'asilbek1') : null)
    }
    return cache.get(userId) ?? name
  }
}

// No 0/O, 1/I/L: a code read aloud or typed from a screenshot should not be mistyped.
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const normalizeCode = (code) => code.toUpperCase().replace(/[^A-Z0-9]/g, '')

async function profileOf(ctx, userId) {
  return await ctx.db.query('chessProfiles').withIndex('by_user', (q) => q.eq('userId', userId)).first()
}

/** A game the caller may see: one of their center's, or a private one they hold the id of
 * (a shared link or a direct invite; ids are not guessable). */
async function getGame(ctx, gameId, centerId) {
  const game = await ctx.db.get(gameId)
  if (!game || (game.centerId !== centerId && !game.private)) throw new ConvexError("O'yin topilmadi")
  return game
}

const isPlayer = (game, userId) => game.whiteId === userId || game.blackId === userId

/** Who may open a game: only its two players. Before it starts, whoever may join it opens it
 * to accept (the invited friend, the holder of a link, anyone of the center for a lobby game).
 * Everyone else sees results and ratings only. */
function canView(game, userId) {
  if (isPlayer(game, userId)) return true
  return game.status === 'waiting' && (!game.invitedId || game.invitedId === userId)
}

async function newCode(ctx) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('')
    const taken = await ctx.db.query('chessProfiles').withIndex('by_code', (q) => q.eq('code', code)).first()
    if (!taken) return code
  }
  throw new ConvexError("Kod yaratib bo'lmadi, qayta urinib ko'ring")
}

/** A player's profile, made if they have none yet (e.g. never opened the online tab). */
async function profileFor(ctx, userId, username, centerId) {
  const existing = await profileOf(ctx, userId)
  if (existing) return existing
  const id = await ctx.db.insert('chessProfiles', { userId, centerId, username, code: await newCode(ctx), rating: 1200, wins: 0, losses: 0, draws: 0, xp: 0, createdAt: Date.now() })
  return await ctx.db.get(id)
}

/** XP for a finished game. Online games need a few real moves, so instant resigns earn nothing. */
const XP_ONLINE = { 1: 30, 0.5: 15, 0: 5 }
const XP_AI = { 1: 10, 0.5: 5, 0: 2 }
const MIN_MOVES_FOR_XP = 10

/** Update both players' rating and record for a finished game; returns the deltas to store. */
async function rate(ctx, game, result) {
  if (!game.whiteId || !game.blackId) return {}
  const w = await profileFor(ctx, game.whiteId, game.whiteName, game.centerId)
  const b = await profileFor(ctx, game.blackId, game.blackName, game.centerId)
  const rw = w.rating ?? 1200
  const rb = b.rating ?? 1200
  const score = result === 'w' ? 1 : result === 'b' ? 0 : 0.5
  const delta = Math.round(32 * (score - 1 / (1 + 10 ** ((rb - rw) / 400))))
  const record = (p, s) => ({
    wins: (p.wins ?? 0) + (s === 1 ? 1 : 0),
    losses: (p.losses ?? 0) + (s === 0 ? 1 : 0),
    draws: (p.draws ?? 0) + (s === 0.5 ? 1 : 0),
  })
  const earns = (game.moves?.length ?? 0) >= MIN_MOVES_FOR_XP
  const wXp = earns ? XP_ONLINE[score] : 0
  const bXp = earns ? XP_ONLINE[1 - score] : 0
  await ctx.db.patch(w._id, { rating: rw + delta, ...record(w, score), xp: (w.xp ?? 0) + wXp })
  await ctx.db.patch(b._id, { rating: rb - delta, ...record(b, 1 - score), xp: (b.xp ?? 0) + bXp })
  return { whiteDelta: delta, blackDelta: -delta, whiteXp: wXp, blackXp: bXp }
}

/** Center leaderboard: everyone may see it. */
export const leaderboard = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await me(ctx, token)
    const rows = await ctx.db.query('chessProfiles').withIndex('by_center', (q) => q.eq('centerId', user.centerId)).collect()
    const nameOf = ghostNamer(ctx, user.id)
    const top = rows
      .filter((p) => (p.wins ?? 0) + (p.losses ?? 0) + (p.draws ?? 0) > 0)
      .sort((a, b) => (b.rating ?? 1200) - (a.rating ?? 1200))
      .slice(0, 20)
    return await Promise.all(top
      .map(async (p) => ({ userId: p.userId, username: await nameOf(p.userId, p.username), rating: p.rating ?? 1200, xp: p.xp ?? 0, wins: p.wins ?? 0, losses: p.losses ?? 0, draws: p.draws ?? 0 })))
  },
})

/** Finished games of the center: who played, who won and how. No moves, no chat. */
export const results = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await me(ctx, token)
    const rows = await ctx.db
      .query('chessGames')
      .withIndex('by_center_status', (q) => q.eq('centerId', user.centerId).eq('status', 'finished'))
      .order('desc')
      .take(15)
    const nameOf = ghostNamer(ctx, user.id)
    return await Promise.all(rows.map(async (g) => ({
      _id: g._id,
      whiteName: await nameOf(g.whiteId, g.whiteName),
      blackName: await nameOf(g.blackId, g.blackName),
      result: g.result,
      reason: g.reason,
      whiteDelta: g.whiteDelta ?? null,
      blackDelta: g.blackDelta ?? null,
      moveCount: g.moves.length,
      updatedAt: g.updatedAt,
    })))
  },
})

/** The caller's own open games (waiting or being played), to go back to them. */
export const myGames = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await me(ctx, token)
    const lists = await Promise.all(
      ['waiting', 'active'].map((status) =>
        ctx.db
          .query('chessGames')
          .withIndex('by_center_status', (q) => q.eq('centerId', user.centerId).eq('status', status))
          .order('desc')
          .take(50),
      ),
    )
    const nameOf = ghostNamer(ctx, user.id)
    return await Promise.all(lists
      .flat()
      .filter((g) => isPlayer(g, user.id))
      .map(async (g) => ({ _id: g._id, status: g.status, whiteName: await nameOf(g.whiteId, g.whiteName), blackName: await nameOf(g.blackId, g.blackName), invitedName: g.invitedName ? await nameOf(g.invitedId, g.invitedName) : null, baseMin: g.baseMin, incSec: g.incSec, moveCount: g.moves.length })))
  },
})

/** The caller's friend code, made on first use. */
export const myProfile = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await me(ctx, token)
    const p = await profileOf(ctx, user.id)
    return { username: user.name, avatar: user.avatar, code: p?.code ?? null, rating: p?.rating ?? 1200, xp: p?.xp ?? 0, wins: p?.wins ?? 0, losses: p?.losses ?? 0, draws: p?.draws ?? 0 }
  },
})

export const ensureProfile = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await me(ctx, token)
    const p = await profileFor(ctx, user.id, user.name, user.centerId)
    return p.code
  },
})

/** XP for a finished game against the computer. Games shorter than a few moves, or closer than
 * 30 seconds to the last award, earn nothing. Returns the XP given. */
export const awardAiXp = mutation({
  args: { token: v.string(), score: v.number(), moves: v.number() },
  handler: async (ctx, { token, score, moves }) => {
    const user = await me(ctx, token)
    if (![0, 0.5, 1].includes(score) || moves < MIN_MOVES_FOR_XP) return 0
    const p = await profileFor(ctx, user.id, user.name, user.centerId)
    const now = Date.now()
    if (p.aiXpAt && now - p.aiXpAt < 30_000) return 0
    const gain = XP_AI[score]
    await ctx.db.patch(p._id, { xp: (p.xp ?? 0) + gain, aiXpAt: now })
    return gain
  },
})

/** Whether a username is already used by anyone: a guest, a student login, a teacher, or a chess
 * player. Case does not matter. */
async function usernameTaken(ctx, name) {
  const lower = name.toLowerCase()
  if (await ctx.db.query('chessGuests').withIndex('by_username', (q) => q.eq('usernameLower', lower)).first()) return true
  for (const login of new Set([name, lower])) {
    if (await ctx.db.query('students').withIndex('by_login', (q) => q.eq('login', login)).first()) return true
    if (await ctx.db.query('teachers').withIndex('by_username', (q) => q.eq('username', login)).first()) return true
  }
  const teachers = await ctx.db.query('teachers').collect()
  if (teachers.some((t) => [t.username, t.fullName].some((n) => n && n.toLowerCase() === lower))) return true
  const profiles = await ctx.db.query('chessProfiles').collect()
  return profiles.some((p) => p.username?.toLowerCase() === lower)
}

/** Anyone may play: pick a username nobody has, get a chess-only token. */
export const guestJoin = mutation({
  args: { username: v.string() },
  handler: async (ctx, { username }) => {
    const name = username.trim().replace(/^@/, '')
    if (!USERNAME_RE.test(name)) throw new ConvexError("Username 3–20 ta belgi bo'lsin: lotin harflari, raqamlar, _ yoki .")
    if (await usernameTaken(ctx, name)) throw new ConvexError('Bu username band, boshqasini tanlang')
    const bytes = crypto.getRandomValues(new Uint8Array(24))
    const token = GUEST_PREFIX + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
    const id = await ctx.db.insert('chessGuests', { username: name, usernameLower: name.toLowerCase(), token, createdAt: Date.now() })
    return { token, userId: `guest:${id}`, username: name }
  },
})

/** Who a chess token belongs to: a guest or a member. Null when it is no longer valid. */
export const whoAmI = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    try {
      const user = await me(ctx, token)
      return { userId: user.id, username: user.name, guest: user.centerId === PUBLIC_CENTER }
    } catch {
      return null
    }
  },
})

/** Challenges sent to the caller that are still waiting for an answer. */
export const myInvites = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const user = await me(ctx, token)
    const rows = await ctx.db
      .query('chessGames')
      .withIndex('by_invited_status', (q) => q.eq('invitedId', user.id).eq('status', 'waiting'))
      .order('desc')
      .take(20)
    const nameOf = ghostNamer(ctx, user.id)
    return await Promise.all(rows.map(async (g) => {
      const fromId = g.whiteName ? g.whiteId : g.blackId
      const raw = g.whiteName ?? g.blackName
      const from = await nameOf(fromId, raw)
      return { _id: g._id, from, fromAvatar: from !== raw ? null : g.whiteAvatar ?? g.blackAvatar ?? null, baseMin: g.baseMin, incSec: g.incSec, createdAt: g.createdAt }
    }))
  },
})

export const decline = mutation({
  args: { token: v.string(), gameId: v.id('chessGames') },
  handler: async (ctx, { token, gameId }) => {
    const user = await me(ctx, token)
    const game = await ctx.db.get(gameId)
    if (!game || game.invitedId !== user.id || game.status !== 'waiting') return
    await ctx.db.delete(gameId)
  },
})

/** Shared lobby of a center: open invitations and games being played now. */
export const lobby = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const { centerId, id: viewerId } = await me(ctx, token)
    const nameOf = ghostNamer(ctx, viewerId)
    const [waiting, active] = await Promise.all(
      ['waiting', 'active'].map((status) =>
        ctx.db
          .query('chessGames')
          .withIndex('by_center_status', (q) => q.eq('centerId', centerId).eq('status', status))
          .order('desc')
          .take(30),
      ),
    )
    const slim = async (g) => ({ _id: g._id, status: g.status, whiteId: g.whiteId, whiteName: await nameOf(g.whiteId, g.whiteName), blackId: g.blackId, blackName: await nameOf(g.blackId, g.blackName), whiteAvatar: (await nameOf(g.whiteId, '')) ? null : g.whiteAvatar ?? null, blackAvatar: (await nameOf(g.blackId, '')) ? null : g.blackAvatar ?? null, moveCount: g.moves.length, baseMin: g.baseMin, incSec: g.incSec, createdAt: g.createdAt })
    const open = (g) => !g.private
    return { waiting: await Promise.all(waiting.filter(open).map(slim)), activeCount: active.length }
  },
})

export const get = query({
  args: { token: v.string(), gameId: v.id('chessGames') },
  handler: async (ctx, { token, gameId }) => {
    const user = await me(ctx, token)
    const game = await getGame(ctx, gameId, user.centerId)
    // A closed friendly game: say so instead of an error, so the page can explain it.
    if (!canView(game, user.id)) return { _id: game._id, closed: true }
    const nameOf = ghostNamer(ctx, user.id)
    const wAlias = await nameOf(game.whiteId, '')
    const bAlias = await nameOf(game.blackId, '')
    return {
      ...game,
      ...(wAlias ? { whiteName: wAlias, whiteAvatar: null } : {}),
      ...(bAlias ? { blackName: bAlias, blackAvatar: null } : {}),
    }
  },
})

/** Open an invitation; the creator picks a colour (or random). */
export const create = mutation({
  args: {
    token: v.string(),
    color: v.union(v.literal('w'), v.literal('b'), v.literal('random')),
    baseMin: v.number(),
    incSec: v.number(),
    /** 'lobby' (everyone in the center sees it), 'link' (whoever gets the link) or 'code'. */
    kind: v.optional(v.union(v.literal('lobby'), v.literal('link'), v.literal('code'))),
    friendCode: v.optional(v.string()),
  },
  handler: async (ctx, { token, color, baseMin, incSec, kind = 'lobby', friendCode }) => {
    if (!CONTROLS.some(([m, i]) => m === baseMin && i === incSec)) throw new ConvexError("Bunday vaqt nazorati yo'q")
    const user = await me(ctx, token)
    let invite = {}
    if (kind === 'code') {
      const code = normalizeCode(friendCode ?? '')
      const friend = code && (await ctx.db.query('chessProfiles').withIndex('by_code', (q) => q.eq('code', code)).first())
      if (!friend) throw new ConvexError('Bunday kodli foydalanuvchi topilmadi')
      if (friend.userId === user.id) throw new ConvexError("Bu o'zingizning kodingiz")
      const friendUser = await ctx.db.get(friend.userId)
      if (!friendUser || friendUser.status === 'removed') throw new ConvexError('Bunday kodli foydalanuvchi topilmadi')
      invite = { private: true, invitedId: friend.userId, invitedName: friend.username }
    } else if (kind === 'link') {
      invite = { private: true }
    }
    const side = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color
    const now = Date.now()
    return await ctx.db.insert('chessGames', {
      centerId: user.centerId,
      status: 'waiting',
      ...invite,
      ...(side === 'w'
        ? { whiteId: user.id, whiteName: user.name, whiteAvatar: user.avatar }
        : { blackId: user.id, blackName: user.name, blackAvatar: user.avatar }),
      fen: new Chess().fen(),
      moves: [],
      baseMin,
      incSec,
      whiteMs: baseMin * 60000,
      blackMs: baseMin * 60000,
      createdAt: now,
      updatedAt: now,
    })
  },
})

export const join = mutation({
  args: { token: v.string(), gameId: v.id('chessGames') },
  handler: async (ctx, { token, gameId }) => {
    const user = await me(ctx, token)
    const game = await getGame(ctx, gameId, user.centerId)
    await takeSeat(ctx, user, gameId, game)
  },
})

/** Play again with the same opponent, colours swapped, same clock. The first player to ask
 * opens a private game inviting the other; the second one asking joins it. Returns its id. */
export const rematch = mutation({
  args: { token: v.string(), gameId: v.id('chessGames') },
  handler: async (ctx, { token, gameId }) => {
    const user = await me(ctx, token)
    const game = await getGame(ctx, gameId, user.centerId)
    if (!isPlayer(game, user.id) || game.status !== 'finished') throw new ConvexError("Qayta o'ynab bo'lmaydi")
    if (game.rematchId) {
      const next = await ctx.db.get(game.rematchId)
      if (next && next.status === 'waiting' && !isPlayer(next, user.id)) await takeSeat(ctx, user, next._id, next)
      if (next) return next._id
    }
    const opponentId = game.whiteId === user.id ? game.blackId : game.whiteId
    const opponentName = game.whiteId === user.id ? game.blackName : game.whiteName
    const side = game.whiteId === user.id ? 'b' : 'w'
    const now = Date.now()
    const id = await ctx.db.insert('chessGames', {
      centerId: game.centerId,
      status: 'waiting',
      private: true,
      invitedId: opponentId,
      invitedName: opponentName,
      ...(side === 'w'
        ? { whiteId: user.id, whiteName: user.name, whiteAvatar: user.avatar }
        : { blackId: user.id, blackName: user.name, blackAvatar: user.avatar }),
      fen: new Chess().fen(),
      moves: [],
      baseMin: game.baseMin,
      incSec: game.incSec,
      whiteMs: game.baseMin * 60000,
      blackMs: game.baseMin * 60000,
      createdAt: now,
      updatedAt: now,
    })
    await ctx.db.patch(gameId, { rematchId: id })
    return id
  },
})

/** Seat `user` in a waiting game and start it. */
async function takeSeat(ctx, user, gameId, game) {
  if (game.status !== 'waiting') throw new ConvexError("Bu o'yin allaqachon boshlangan")
  if (game.whiteId === user.id || game.blackId === user.id) throw new ConvexError("O'z taklifingizga qo'shila olmaysiz")
  if (game.invitedId && game.invitedId !== user.id) throw new ConvexError('Bu taklif boshqa foydalanuvchiga yuborilgan')
  const seat = game.whiteId
    ? { blackId: user.id, blackName: user.name, blackAvatar: user.avatar }
    : { whiteId: user.id, whiteName: user.name, whiteAvatar: user.avatar }
  const now = Date.now()
  await ctx.db.patch(gameId, { ...seat, status: 'active', turnStartedAt: now, updatedAt: now })
  if (game.whiteMs) await scheduleFlag(ctx, gameId, game.whiteMs, 0)
}

export const move = mutation({
  args: { token: v.string(), gameId: v.id('chessGames'), from: v.string(), to: v.string(), promotion: v.optional(v.string()) },
  handler: async (ctx, { token, gameId, from, to, promotion }) => {
    const user = await me(ctx, token)
    const game = await getGame(ctx, gameId, user.centerId)
    if (game.status !== 'active') throw new ConvexError("O'yin faol emas")
    const now = Date.now()
    if (await flagIfOut(ctx, game, now)) return
    const chess = new Chess(game.fen)
    const mine = chess.turn() === 'w' ? game.whiteId : game.blackId
    if (mine !== user.id) throw new ConvexError('Hozir sizning navbatingiz emas')
    let m
    try {
      m = chess.move({ from, to, promotion: promotion ?? 'q' })
    } catch {
      throw new ConvexError("Noto'g'ri yurish")
    }
    const patch = { fen: chess.fen(), moves: [...game.moves, m.san], lastFrom: m.from, lastTo: m.to, updatedAt: now }
    if (game.turnStartedAt) {
      const { key, left } = clockOf(game, now)
      patch[key] = left + (game.incSec ?? 0) * 1000
      patch.turnStartedAt = now
    }
    if (chess.isGameOver()) {
      patch.status = 'finished'
      if (chess.isCheckmate()) Object.assign(patch, { result: m.color, reason: 'mat' })
      else Object.assign(patch, { result: 'draw', reason: chess.isStalemate() ? 'pat' : 'durang' })
      Object.assign(patch, await rate(ctx, game, patch.result))
    }
    await ctx.db.patch(gameId, patch)
    if (!patch.status && game.turnStartedAt) {
      const next = m.color === 'w' ? game.blackMs : game.whiteMs
      await scheduleFlag(ctx, gameId, next, patch.moves.length)
    }
  },
})

/** Resign an active game, or withdraw one's own invitation. */
export const leave = mutation({
  args: { token: v.string(), gameId: v.id('chessGames') },
  handler: async (ctx, { token, gameId }) => {
    const user = await me(ctx, token)
    const game = await getGame(ctx, gameId, user.centerId)
    if (game.whiteId !== user.id && game.blackId !== user.id) throw new ConvexError("Siz bu o'yinda emassiz")
    if (game.status === 'waiting') return await ctx.db.delete(gameId)
    if (game.status !== 'active') return
    const now = Date.now()
    if (await flagIfOut(ctx, game, now)) return
    const winner = game.whiteId === user.id ? 'b' : 'w'
    const patch = { status: 'finished', result: winner, reason: 'taslim', updatedAt: now, ...(await rate(ctx, game, winner)) }
    if (game.turnStartedAt) {
      const { key, left } = clockOf(game, now)
      patch[key] = left
    }
    await ctx.db.patch(gameId, patch)
  },
})

/** The last messages of a game, oldest first. Players and spectators may read. */
export const messages = query({
  args: { token: v.string(), gameId: v.id('chessGames') },
  handler: async (ctx, { token, gameId }) => {
    const user = await me(ctx, token)
    const game = await getGame(ctx, gameId, user.centerId)
    // The chat is between the two players: nobody else reads it, not even in a center game.
    if (!isPlayer(game, user.id)) return []
    const rows = await ctx.db.query('chessMessages').withIndex('by_game', (q) => q.eq('gameId', gameId)).order('desc').take(60)
    const nameOf = ghostNamer(ctx, user.id)
    return await Promise.all(rows.reverse().map(async (m) => ({ _id: m._id, userId: m.userId, name: await nameOf(m.userId, m.name), text: m.text, createdAt: m.createdAt })))
  },
})

/** Only the two players write; short messages, not faster than one every 600 ms. */
export const send = mutation({
  args: { token: v.string(), gameId: v.id('chessGames'), text: v.string() },
  handler: async (ctx, { token, gameId, text }) => {
    const user = await me(ctx, token)
    const game = await getGame(ctx, gameId, user.centerId)
    if (!isPlayer(game, user.id)) throw new ConvexError('Faqat o‘yinchilar yoza oladi')
    const clean = text.replace(/\s+/g, ' ').trim().slice(0, 200)
    if (!clean) return
    const now = Date.now()
    const last = await ctx.db.query('chessMessages').withIndex('by_game', (q) => q.eq('gameId', gameId)).order('desc').first()
    if (last && last.userId === user.id && now - last.createdAt < 600) throw new ConvexError('Juda tez yozyapsiz')
    await ctx.db.insert('chessMessages', { gameId, userId: user.id, name: user.name, text: clean, createdAt: now })
  },
})
