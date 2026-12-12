/** Attendance colour band: 85%+ good, 70%+ watch, below that act. */
export function attendanceTone(rate) {
  if (rate == null) return 'brand'
  return rate >= 85 ? 'ok' : rate >= 70 ? 'warn' : 'danger'
}

export const fmtNum = (n) => Math.round(Number(n ?? 0)).toLocaleString('ru-RU')
