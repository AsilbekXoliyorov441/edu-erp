export const VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }
const START_COUNT = { p: 8, n: 2, b: 2, r: 2, q: 1 }
const ORDER = ['q', 'r', 'b', 'n', 'p']

/** Pieces each side has taken from the other, biggest first. */
export function capturedPieces(game) {
  const left = { w: {}, b: {} }
  for (const row of game.board()) for (const sq of row) if (sq) left[sq.color][sq.type] = (left[sq.color][sq.type] ?? 0) + 1
  const taken = (victim) => ORDER.flatMap((t) => Array(Math.max(0, START_COUNT[t] - (left[victim][t] ?? 0))).fill(t))
  return { w: taken('b'), b: taken('w') }
}

/** White's material lead in pawns. */
export function materialDiff(game) {
  let d = 0
  for (const row of game.board()) for (const sq of row) if (sq) d += (sq.color === 'w' ? 1 : -1) * VALUES[sq.type]
  return Math.round(d / 100)
}

/** Material plus a little for central squares, from white's side. */
function evaluate(game) {
  let score = 0
  const board = game.board()
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = board[r][f]
      if (!sq) continue
      const center = sq.type === 'p' || sq.type === 'n' ? 14 - 2 * (Math.abs(3.5 - r) + Math.abs(3.5 - f)) : 0
      const v = VALUES[sq.type] + center
      score += sq.color === 'w' ? v : -v
    }
  }
  return score
}

function search(game, depth, alpha, beta, maximizing) {
  if (game.isCheckmate()) return maximizing ? -100000 - depth : 100000 + depth
  if (game.isDraw()) return 0
  if (depth === 0) return evaluate(game)
  let best = maximizing ? -Infinity : Infinity
  for (const m of game.moves()) {
    game.move(m)
    const s = search(game, depth - 1, alpha, beta, !maximizing)
    game.undo()
    if (maximizing) {
      best = Math.max(best, s)
      alpha = Math.max(alpha, best)
    } else {
      best = Math.min(best, s)
      beta = Math.min(beta, best)
    }
    if (beta <= alpha) break
  }
  return best
}

/** Computer move for the side to move. Level 1 sometimes blunders on purpose. */
export function bestMove(game, depth) {
  const white = game.turn() === 'w'
  const moves = game.moves({ verbose: true }).sort(() => Math.random() - 0.5)
  if (!moves.length) return null
  if (depth === 1 && Math.random() < 0.3) return moves[0]
  let best = moves[0]
  let bestScore = white ? -Infinity : Infinity
  for (const m of moves) {
    game.move(m)
    const s = search(game, depth - 1, -Infinity, Infinity, !white)
    game.undo()
    if (white ? s > bestScore : s < bestScore) {
      bestScore = s
      best = m
    }
  }
  return best
}

export const LEVELS = [
  { id: 1, label: 'Oson', elo: 800 },
  { id: 2, label: "O'rta", elo: 1200 },
  { id: 3, label: 'Qiyin', elo: 1600 },
]

/** Local record against the computer, kept on this device. */
const STATS_KEY = 'chess-stats-v1'
export function readStats() {
  try {
    return { wins: 0, losses: 0, draws: 0, rating: 1200, history: [], ...JSON.parse(localStorage.getItem(STATS_KEY) || '{}') }
  } catch {
    return { wins: 0, losses: 0, draws: 0, rating: 1200, history: [] }
  }
}
export function recordResult(score, opponentElo) {
  const s = readStats()
  const expected = 1 / (1 + 10 ** ((opponentElo - s.rating) / 400))
  const rating = Math.max(100, Math.round(s.rating + 32 * (score - expected)))
  const next = {
    ...s,
    rating,
    wins: s.wins + (score === 1 ? 1 : 0),
    losses: s.losses + (score === 0 ? 1 : 0),
    draws: s.draws + (score === 0.5 ? 1 : 0),
    history: [{ at: Date.now(), score, opponentElo, rating }, ...s.history].slice(0, 30),
  }
  localStorage.setItem(STATS_KEY, JSON.stringify(next))
  return next
}

/** How much slower than written the board's move and battle animations play. */
export const FX_SLOW = 1.7

/** How long a move's animation takes on screen (ms), so the computer waits for it to finish. */
export function moveAnimMs(move) {
  if (!move) return 0
  if (move.captured) return 1450 * FX_SLOW
  return 320 * FX_SLOW
}

/** Level from XP: each level needs 100 XP more than the one before (100, 200, 300, …). */
export function xpInfo(xp = 0) {
  let level = 1
  let need = 100
  let left = Math.max(0, xp)
  while (left >= need) {
    left -= need
    level += 1
    need += 100
  }
  return { level, into: left, need, pct: Math.floor((left / need) * 100) }
}
