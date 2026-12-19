import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Flame,
  Loader2,
  Lock,
  Medal,
  Music,
  Shield,
  Split,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react'
import { CodeBlock } from '@/shared/ui/code-block'
import { playSound, setMusicIntensity, useSoundStore } from '@/shared/lib/sound/gameSounds'
import { CONFETTI_PIECES, OPTION_STYLES, heroOf, teamOf, usesPhoto } from '@/pages/GamePage/gameTheme'
import { GAME_HEROES, GAME_POWERUPS, GAME_REACTIONS, PHOTO_HERO_ID } from '@/shared/config/constants'
import { AvatarUploadButton } from '@/features/upload-avatar/ui/AvatarUploadButton'

/** Full-bleed blue "stage" every game screen sits on — the place where the game happens,
 * visually set apart from the admin UI around it. */
export function GameStage({ children }) {
  return (
    <div
    >
      <div
        aria-hidden="true"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '22px 22px' }}
      />
      <div aria-hidden="true" />
      <div aria-hidden="true" />
      {children}
    </div>
  )
}

/** White card on the stage. */
export function StageCard({ children }) {
  return (
    <div>
      {children}
    </div>
  )
}

export function SoundToggle({ withMusic = false }) {
  const muted = useSoundStore((s) => s.muted)
  const toggle = useSoundStore((s) => s.toggleMuted)
  const musicOn = useSoundStore((s) => s.musicOn)
  const toggleMusic = useSoundStore((s) => s.toggleMusic)
  return (
    <>
      {withMusic && !muted && (
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={musicOn ? "Musiqani o'chirish" : 'Musiqani yoqish'}
          title={musicOn ? "Musiqani o'chirish" : 'Musiqani yoqish'}
        >
          <Music />
          {!musicOn && <span />}
        </button>
      )}
      <button
      type="button"
      onClick={toggle}
      aria-label={muted ? 'Ovozni yoqish' : "Ovozni o'chirish"}
      title={muted ? 'Ovozni yoqish' : "Ovozni o'chirish"}
    >
      {muted ? <VolumeX /> : <Volume2 />}
      </button>
    </>
  )
}

/** Dot progress through the questions. */
export function QuestionDots({ total }) {
  return (
    <div>
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
        />
      ))}
    </div>
  )
}

/** "3, 2, 1…" before a question, with a beat on every number. */
export function LeadIn({ secondsLeft, index, total, isFinal }) {
  useEffect(() => {
    if (secondsLeft > 0) playSound('count')
  }, [secondsLeft])

  return (
    <div>
      <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        {index + 1}-savol / {total}
      </motion.p>
      {isFinal && (
        <motion.p
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
        >
          <Zap /> OXIRGI SAVOL — 2× BALL
        </motion.p>
      )}
      <AnimatePresence mode="popLayout">
        <motion.span
          key={secondsLeft}
          initial={{ scale: 2.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        >
          {Math.max(1, secondsLeft)}
        </motion.span>
      </AnimatePresence>
      <p>Tayyor turing…</p>
    </div>
  )
}

/** Countdown: a shrinking bar plus the seconds, ticking audibly in the last 5 seconds. */
export function TimerBar({ secondsLeft, fraction }) {
  const urgent = secondsLeft <= 5
  const lastTick = useRef(null)

  useEffect(() => {
    if (urgent && secondsLeft > 0 && lastTick.current !== secondsLeft) playSound(secondsLeft <= 3 ? 'heartbeat' : 'tick')
    lastTick.current = secondsLeft
    setMusicIntensity(urgent ? 1 : 0)
  }, [secondsLeft, urgent])

  return (
    <motion.div
      animate={secondsLeft <= 3 && secondsLeft > 0 ? { x: [0, -3, 3, -2, 2, 0] } : { x: 0 }}
      transition={{ duration: 0.35 }}
      key={secondsLeft <= 3 ? `shake-${secondsLeft}` : 'still'}
    >
      <motion.span
        key={urgent ? secondsLeft : 'calm'}
        initial={urgent ? { scale: 1.35 } : false}
        animate={{ scale: 1 }}
      >
        {secondsLeft}
      </motion.span>
      <div>
        <div
          style={{ width: `${fraction * 100}%` }}
        />
      </div>
    </motion.div>
  )
}

export function QuestionCard({ question }) {
  return (
    <StageCard>
      {question.isCode ? (
        <div>
          <CodeBlock code={question.text} />
        </div>
      ) : (
        <p>{question.text}</p>
      )}
      {question.imageUrl && (
        <img src={question.imageUrl} alt="" />
      )}
    </StageCard>
  )
}

/** The four answers as big tiles. On reveal the correct one gets a check, the rest fade, and
 * each tile shows how many picked it. */
export function OptionTiles({
  question,
  selectedIndex = null,
  onSelect,
  disabled = false,
  showCounts = false,
  hiddenIndices = [],
}) {
  const revealed = question.correctIndex !== null && question.correctIndex !== undefined
  const total = question.distribution?.reduce((s, n) => s + n, 0) ?? 0

  return (
    <div>
      {question.options.map((option, i) => {
        const style = OPTION_STYLES[i]
        const isCorrect = revealed && i === question.correctIndex
        const isPicked = selectedIndex === i
        const dimmed = revealed ? !isCorrect : selectedIndex !== null && !isPicked
        const count = question.distribution?.[i] ?? 0
        const eliminated = !revealed && hiddenIndices.includes(i)
        const interactive = onSelect && !disabled && !eliminated
        return (
          <motion.button
            key={i}
            type="button"
            disabled={!interactive}
            onClick={() => onSelect?.(i)}
            initial={{ opacity: 0, y: 14 }}
            animate={{
              opacity: eliminated ? 0.15 : dimmed ? 0.35 : 1,
              y: 0,
              scale: isCorrect ? 1.02 : eliminated ? 0.94 : 1,
              rotate: eliminated ? (i % 2 ? 1.5 : -1.5) : 0,
            }}
            transition={{ delay: revealed ? 0 : i * 0.06 }}
            whileHover={interactive ? { y: -3 } : undefined}
            whileTap={interactive ? { scale: 0.96 } : undefined}
          >
            {eliminated && (
              <span>
                <X  strokeWidth={3} />
              </span>
            )}
            <span>
              {style.letter}
            </span>
            <style.icon />
            <span>{option}</span>
            {isCorrect && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
              >
                <Check  strokeWidth={3} />
              </motion.span>
            )}
            {revealed && isPicked && !isCorrect && (
              <span>
                <X  strokeWidth={3} />
              </span>
            )}
            {showCounts && revealed && (
              <>
                <span>{count}</span>
                <span>
                  <motion.span
                    initial={{ width: 0 }}
                    animate={{ width: total ? `${(count / total) * 100}%` : 0 }}
                    transition={{ duration: 0.6 }}
                  />
                </span>
              </>
            )}
          </motion.button>
        )
      })}
    </div>
  )
}

function RankDelta({ rank, prevRank }) {
  if (!prevRank || prevRank === rank) return null
  const up = prevRank > rank
  return (
    <span>
      {up ? <ArrowUp /> : <ArrowDown />}
      {Math.abs(prevRank - rank)}
    </span>
  )
}


export function Leaderboard({ entries, limit = 10, showTeams = false }) {
  return (
    <div>
      <AnimatePresence initial={false}>
        {entries.slice(0, limit).map((p) => (
          <motion.div
            layout
            key={p.playerId}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ layout: { type: 'spring', stiffness: 350, damping: 30 } }}
          >
            <span
            >
              {p.rank}
            </span>
            <HeroAvatar player={p} size="xs" teamColor={showTeams ? teamOf(p.team).color : undefined} />
            <span>{p.fullName}</span>
            {p.lastBoost === 'double' && (
              <span title="2× ball">
                2×
              </span>
            )}
            {p.lastBoost === 'shield' && <Shield title="Qalqon" />}
            <RankDelta rank={p.rank} prevRank={p.prevRank} />
            {p.streak >= 2 && (
              <span>
                <Flame />
                {p.streak}
              </span>
            )}
            {p.lastPoints > 0 && (
              <motion.span
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
              >
                +{p.lastPoints}
              </motion.span>
            )}
            <span>{p.score}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export function TeamStandings({ teams }) {
  const best = Math.max(1, ...teams.map((t) => t.score))
  return (
    <div>
      {teams.map((t, i) => {
        const team = teamOf(t.team)
        return (
          <motion.div layout key={t.team}>
            <div>
              <span>
                {i === 0 && t.score > 0 ? <Medal /> : <span />}
                <span  style={{ background: team.color }} />
                {team.name}
                <span>({t.members})</span>
              </span>
              <span>{t.score}</span>
            </div>
            <div>
              <motion.div
                style={{ background: team.color }}
                initial={{ width: 0 }}
                animate={{ width: `${(t.score / best) * 100}%` }}
                transition={{ duration: 0.7 }}
              />
            </div>
          </motion.div>
        )
      })}
      <p>Jamoa bali — a'zolar ballining o'rtachasi</p>
    </div>
  )
}

/** `delay` lines each step up with the drum roll: 3rd, then 2nd, then 1st on the crash. */
const PODIUM = [
  { place: 2, medal: '🥈', delay: 1.0 },
  { place: 1, medal: '🏆', delay: 1.8 },
  { place: 3, medal: '🥉', delay: 0.45 },
]

export function Podium({ entries }) {
  return (
    <div>
      {PODIUM.map(({ place, medal, delay }) => {
        const p = entries[place - 1]
        if (!p) return <div key={place} />
        return (
          <motion.div
            key={place}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay, type: 'spring', stiffness: place === 1 ? 200 : 120 }}
          >
            <motion.div
              animate={place === 1 ? { y: [0, -8, 0] } : undefined}
              transition={{ repeat: Infinity, duration: 1.6 }}
            >
              {place === 1 && (
                <motion.span
                  initial={{ y: -30, opacity: 0, rotate: -30 }}
                  animate={{ y: 0, opacity: 1, rotate: -12 }}
                  transition={{ delay: 2.3, type: 'spring' }}
                >
                  👑
                </motion.span>
              )}
              <HeroAvatar player={p} size={place === 1 ? 'lg' : 'md'} />
              <span>{medal}</span>
            </motion.div>
            <p>{p.fullName}</p>
            <p>{p.score} ball</p>
            <div
            >
              {place}
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}

/** One-shot confetti burst over its container. */
export function Confetti() {
  return (
    <div aria-hidden="true">
      {CONFETTI_PIECES.map((c) => (
        <motion.span
          key={c.id}
          style={{
            left: `${c.left}%`,
            width: c.size,
            height: c.round ? c.size : c.size * 0.45,
            background: c.color,
            borderRadius: c.round ? '9999px' : '2px',
          }}
          initial={{ y: -20, x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: 700, x: c.drift, rotate: c.rotate, opacity: [1, 1, 0] }}
          transition={{ duration: c.duration, delay: c.delay, ease: 'easeIn' }}
        />
      ))}
    </div>
  )
}


/** A player's avatar: their own photo, or an emoji hero on its gradient. Pass `player` (a
 * leaderboard row) or the individual props. `teamColor` adds a ring in team games. */
export function HeroAvatar({ player, heroId = player?.hero, fallbackKey = player?.playerId ?? '', photoUrl = player?.photoUrl, teamColor }) {
  const [broken, setBroken] = useState(false)
  if (usesPhoto(heroId, photoUrl) && !broken) {
    return (
      <span
        style={{ boxShadow: teamColor ? `0 0 0 3px ${teamColor}` : undefined }}
        title={player?.fullName}
      >
        <img src={photoUrl} alt=""  onError={() => setBroken(true)} draggable={false} />
      </span>
    )
  }
  const hero = heroOf(heroId === PHOTO_HERO_ID ? null : heroId, fallbackKey)
  return (
    <span
      style={{
        background: `linear-gradient(135deg, ${hero.from}, ${hero.to})`,
        boxShadow: teamColor ? `0 0 0 3px ${teamColor}` : undefined,
      }}
      title={hero.name}
    >
      <span aria-hidden="true">{hero.emoji}</span>
    </span>
  )
}

/** Hero selection before joining. Heroes other players already took are locked and show
 * who has them. */
export function HeroPicker({ selected, onSelect, takenBy, onConfirm, busy, confirmLabel = "Shu qahramon bilan kirish", photoUrl }) {
  const isPhoto = selected === PHOTO_HERO_ID && !!photoUrl
  const chosen = isPhoto ? { id: PHOTO_HERO_ID, name: 'Mening rasmim', emoji: '📸' } : GAME_HEROES.find((h) => h.id === selected)

  return (
    <div>
      <div>
        <h3>Kim bo'lib o'ynaysiz?</h3>
        <p>O'z rasmingiz yoki qahramon — u sizni kutish zalida, reytingda va podiumda ko'rsatadi</p>
      </div>

      <div>
        <AnimatePresence mode="popLayout">
          {chosen && (
            <motion.div
              key={chosen.id}
              initial={{ scale: 0.3, rotate: -20, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.3, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 16 }}
            >
              <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}>
                <HeroAvatar heroId={chosen.id} photoUrl={photoUrl} size="xl" />
              </motion.div>
              <p>{chosen.name}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <PhotoChoice photoUrl={photoUrl} selected={isPhoto} onSelect={() => onSelect(PHOTO_HERO_ID)} />

      <div>
        <span /> yoki qahramon tanlang <span />
      </div>

      <div>
        {GAME_HEROES.map((hero, i) => {
          const owner = takenBy.get(hero.id)
          const isSelected = hero.id === selected
          return (
            <motion.button
              key={hero.id}
              type="button"
              disabled={!!owner}
              onClick={() => {
                playSound('select')
                onSelect(hero.id)
              }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.025 }}
              whileHover={owner ? undefined : { y: -4 }}
              whileTap={owner ? undefined : { scale: 0.92 }}
              style={{ background: `linear-gradient(135deg, ${hero.from}, ${hero.to})` }}
            >
              <span>{hero.emoji}</span>
              <span>{hero.name}</span>
              {owner && (
                <span>
                  <Lock />
                  <span>{owner}</span>
                </span>
              )}
              {isSelected && (
                <span>
                  <Check  strokeWidth={3} />
                </span>
              )}
            </motion.button>
          )
        })}
      </div>

      <motion.button
        type="button"
        onClick={onConfirm}
        disabled={!selected || busy}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
      >
        {chosen ? `${chosen.emoji} ${confirmLabel}` : 'Qahramon tanlang'}
      </motion.button>
    </div>
  )
}

/** "Play as me": the student's profile photo as a big first choice, or an upload prompt. */
function PhotoChoice({ photoUrl, selected, onSelect }) {
  if (!photoUrl) {
    return (
      <AvatarUploadButton onUploaded={onSelect}>
        {(open, busy) => (
          <motion.button
            type="button"
            onClick={open}
            disabled={busy}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <span>
              {busy ? <Loader2 /> : <Camera />}
            </span>
            <span>
              <span>O'z rasmingiz bilan o'ynang 📸</span>
              <span>Rasm yuklang — u profilingizga ham saqlanadi</span>
            </span>
          </motion.button>
        )}
      </AvatarUploadButton>
    )
  }

  return (
    <div>
      <motion.button
        type="button"
        onClick={() => {
          playSound('select')
          onSelect()
        }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <img src={photoUrl} alt="" />
        <span>
          <span>Mening rasmim</span>
          <span>Hamma sizni o'z yuzingiz bilan ko'radi</span>
        </span>
        {selected && (
          <span>
            <Check  strokeWidth={3} />
          </span>
        )}
      </motion.button>
      <AvatarUploadButton onUploaded={onSelect}>
        {(open, busy) => (
          <button
            type="button"
            onClick={open}
            disabled={busy}
            title="Boshqa rasm yuklash"
            aria-label="Boshqa rasm yuklash"
          >
            {busy ? <Loader2 /> : <Camera />}
          </button>
        )}
      </AvatarUploadButton>
    </div>
  )
}

/* ---------------------------------------------------------- reactions ------------- */

/** Floating emoji reactions over the whole stage. Only reactions that arrive after the
 * screen opened float — old ones are skipped. */
export function ReactionLayer({ reactions = [], withSound = false }) {
  const seen = useRef(null)
  const [flying, setFlying] = useState([])

  useEffect(() => {
    if (seen.current === null) {
      seen.current = new Set(reactions.map((r) => r.id))
      return
    }
    const fresh = reactions.filter((r) => !seen.current.has(r.id))
    if (fresh.length === 0) return
    fresh.forEach((r) => seen.current.add(r.id))
    if (withSound) playSound('pop')
    setFlying((list) => [
      ...list.slice(-30),
      ...fresh.map((r) => ({ ...r, x: 8 + Math.random() * 84, drift: (Math.random() - 0.5) * 120, scale: 0.9 + Math.random() * 0.6 })),
    ])
  }, [reactions, withSound])

  return (
    <div aria-hidden="true">
      <AnimatePresence>
        {flying.map((r) => (
          <motion.div
            key={r.id}
            style={{ left: `${r.x}%` }}
            initial={{ y: 40, opacity: 0, scale: 0.4 }}
            animate={{ y: -520, x: r.drift, opacity: [0, 1, 1, 0], scale: r.scale }}
            transition={{ duration: 3.2, ease: 'easeOut' }}
            onAnimationComplete={() => setFlying((list) => list.filter((x) => x.id !== r.id))}
          >
            <span>{r.emoji}</span>
            <span>
              <HeroAvatar player={r} size="xs" />
              {r.fullName.split(' ')[0]}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

/** Emoji buttons a player taps to react. */
export function ReactionBar({ onReact }) {
  return (
    <div>
      {GAME_REACTIONS.map((emoji) => (
        <motion.button
          key={emoji}
          type="button"
          whileHover={{ scale: 1.2, y: -3 }}
          whileTap={{ scale: 0.8 }}
          onClick={() => {
            playSound('pop')
            onReact(emoji)
          }}
          aria-label={`Reaksiya ${emoji}`}
        >
          {emoji}
        </motion.button>
      ))}
    </div>
  )
}

/* ----------------------------------------------------------- power-ups ------------- */

const POWERUP_ICONS = { fifty: Split, double: Zap, shield: Shield }

/** Once-per-game boosts above the answer tiles. 50/50 fires immediately; 2× and the shield
 * are armed and ride along with the answer. */
export function PowerUpBar({ available, armed, onArm, onFifty, fiftyUsedNow, busy }) {
  return (
    <div>
      {GAME_POWERUPS.map((p) => {
        const Icon = POWERUP_ICONS[p.id]
        const isArmed = armed === p.id || (p.id === 'fifty' && fiftyUsedNow)
        const usable = available[p.id] && !busy
        return (
          <motion.button
            key={p.id}
            type="button"
            title={p.hint}
            disabled={!usable && !isArmed}
            onClick={() => (p.id === 'fifty' ? onFifty() : onArm(armed === p.id ? null : p.id))}
            whileHover={usable ? { y: -2 } : undefined}
            whileTap={usable ? { scale: 0.94 } : undefined}
            animate={isArmed ? { scale: [1, 1.06, 1] } : { scale: 1 }}
            transition={isArmed ? { repeat: Infinity, duration: 1 } : undefined}
          >
            <Icon />
            {p.label}
            {isArmed && p.id !== 'fifty' && (
              <span>faol</span>
            )}
          </motion.button>
        )
      })}
    </div>
  )
}

/** Big "OLOVDA!" banner for a 3+ streak. */
export function OnFireBanner({ streak }) {
  return (
    <motion.div
      initial={{ scale: 0, rotate: -8 }}
      animate={{ scale: [0, 1.25, 1], rotate: [-8, 4, -2] }}
      transition={{ delay: 0.5, duration: 0.6 }}
    >
      <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 0.6 }}>
        🔥
      </motion.span>
      Olovda! {streak} ketma-ket
      <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.3 }}>
        🔥
      </motion.span>
    </motion.div>
  )
}
