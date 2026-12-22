const HOUR_MS = 3600000

/** Groups that still need homework, most important first: those whose next lesson is within a
 * day, then those whose lesson ended over an hour ago, then the rest; inside each level the
 * one with the least time left leads. A group drops out when its next lesson begins. */
export function rankOwed(rows, now) {
  return rows
    .filter((r) => r.until > now)
    .map((r) => ({ ...r, level: r.until - now <= 24 * HOUR_MS ? 0 : now - r.endedAt >= HOUR_MS ? 1 : 2 }))
    .sort((a, b) => a.level - b.level || a.until - b.until || a.endedAt - b.endedAt)
}

/** "3 soat", "2 kun 4 soat", "25 daqiqa". */
export function duration(ms) {
  const minutes = Math.max(1, Math.floor(ms / 60000))
  const h = Math.floor(minutes / 60)
  if (h >= 24) return `${Math.floor(h / 24)} kun${h % 24 ? ` ${h % 24} soat` : ''}`
  return h >= 1 ? `${h} soat` : `${minutes} daqiqa`
}
