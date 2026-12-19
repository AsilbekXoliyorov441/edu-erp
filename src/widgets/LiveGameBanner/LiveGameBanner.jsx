import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { Play } from 'lucide-react'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { useActiveGameForMe } from '@/entities/game/model/store'
import { playSound, unlockAudio } from '@/shared/lib/sound/gameSounds'
import { ROUTES } from '@/shared/config/constants'

/** Student-only strip shown on every page while their group has a live game, so nobody
 * misses the start — with a notification sound and toast the moment a new game opens.
 * Hidden on the game page itself. */
export function LiveGameBanner() {
  const game = useActiveGameForMe()
  const { pathname } = useLocation()
  const onGamePage = pathname.startsWith(`${ROUTES.GAMES}/`)
  const visible = game && !onGamePage
  const announcedId = useRef(null)

  useEffect(() => {
    const unlock = unlockAudio()
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  useEffect(() => {
    if (!game || game.id === announcedId.current) return
    announcedId.current = game.id
    if (onGamePage) return
    playSound('notify')
    toast("Jonli o'yin boshlandi", { description: `${game.title} — hoziroq qo'shiling` })
  }, [game, onGamePage])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div key="game" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
          <div role="status">
            <Badge variant="destructive">
              <span  aria-hidden="true" /> Jonli
            </Badge>
            <div>
              <p>{game.title}</p>
              <p>
                {game.status === 'lobby' ? "Ustoz o'yin xonasini ochdi." : "O'yin davom etmoqda."}
              </p>
            </div>
            <Button asChild size="sm">
              <Link to={ROUTES.game(game.id)}>
                <Play /> Qo'shilish
              </Link>
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
