import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { RotateCcw } from 'lucide-react'
import { clockLabel, useClockStore } from '@/pages/TownPage/scene/dayNight'

function fmt(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
}

/** HUD clock: day or night and the time until it switches. Staff can force day or night on
 * their own screen to preview it. */
export function DayClock({ staff }) {
  const [now, setNow] = useState(() => Date.now())
  const [open, setOpen] = useState(false)
  const forced = useClockStore((s) => s.forced)
  const noNight = useClockStore((s) => s.noNight)
  const force = useClockStore((s) => s.force)
  const reset = useClockStore((s) => s.reset)

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  // back to the real clock when leaving the town
  useEffect(() => () => useClockStore.getState().reset(), [])

  const { isDay, name, msLeft } = clockLabel(now)

  return (
    <div>
      <button
        type="button"
        onClick={() => staff && setOpen((v) => !v)}
        title={staff ? "Kun / tunni almashtirib ko'rish (faqat sizning ekraningizda)" : undefined}
      >
        <span>{isDay ? '☀️' : '🌙'}</span>
        <span>{name}</span>
        {noNight && !forced ? null : msLeft !== null ? (
          <span>
            {isDay ? 'tunga' : 'kunga'} {fmt(msLeft)}
          </span>
        ) : (
          <span>QO'LDA</span>
        )}
      </button>

      <AnimatePresence>
        {staff && open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
          >
            <div>
              <p>⏱️ Kun / tun</p>
              <p>Faqat sizning ekraningizda — o'quvchilar odatdagi vaqtni ko'radi.</p>
            </div>
            <div>
              {[
                ['day', '☀️ Kun'],
                ['night', '🌙 Tun'],
              ].map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => force(mode)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={reset}
              disabled={!forced}
            >
              <RotateCcw /> Haqiqiy vaqtga qaytish
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
