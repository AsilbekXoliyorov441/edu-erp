import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ChevronRight,
  Eye,
  Flag,
  Flame,
  Gamepad2,
  Loader2,
  Play,
  Timer,
  Trophy,
  Users,
  XCircle,
  Zap,
} from 'lucide-react'
import { EmptyState } from '@/shared/ui/empty-state'
import { AnimatedNumber } from '@/shared/ui/animated-number'
import { playSound, setMusic, unlockAudio } from '@/shared/lib/sound/gameSounds'
import { useGameActions, useGameState, useQuestionClock, useServerClockOffset } from '@/entities/game/model/store'
import { PHOTO_HERO_ID, ROUTES } from '@/shared/config/constants'
import { OPTION_STYLES, heroName, readLastHero, saveLastHero, teamOf } from '@/pages/GamePage/gameTheme'
import {
  Confetti,
  GameStage,
  HeroAvatar,
  HeroPicker,
  LeadIn,
  Leaderboard,
  OnFireBanner,
  OptionTiles,
  Podium,
  PowerUpBar,
  QuestionCard,
  QuestionDots,
  ReactionBar,
  ReactionLayer,
  SoundToggle,
  StageCard,
  TeamStandings,
  TimerBar,
} from '@/pages/GamePage/gameUi'

function useAction(fn) {
  const [busy, setBusy] = useState(false)
  const run = async (...args) => {
    setBusy(true)
    try {
      await fn(...args)
    } catch (err) {
      toast.error(err.data ?? 'Xatolik yuz berdi')
    } finally {
      setBusy(false)
    }
  }
  return [run, busy]
}

/** Plays `name` once each time `key` becomes a new non-null value (including on mount). */
function useSoundOnce(key, name) {
  const last = useRef(null)
  useEffect(() => {
    if (key !== null && key !== last.current && name) playSound(name)
    last.current = key
  }, [key, name])
}

/** Background loop for this screen; silence when it unmounts. */
function useMusic(kind) {
  useEffect(() => {
    setMusic(kind)
  }, [kind])
  useEffect(() => () => setMusic(null), [])
}

function StageHeader({ state, right, withMusic = false }) {
  const inQuestion = state.status === 'question' || state.status === 'reveal'
  return (
    <div>
      <div>
        <div>
          <Link
            to={ROUTES.GAMES}
            aria-label="Orqaga"
          >
            <ArrowLeft />
          </Link>
          <div>
            <h2>
              {state.status !== 'finished' && (
                <span>
                  <span /> LIVE
                </span>
              )}
              <span>{state.title}</span>
            </h2>
            <p>
              {state.groupName} • {state.mode === 'team' ? "Jamoaviy o'yin" : "Yakka o'yin"}
            </p>
          </div>
        </div>
        <div>
          {inQuestion && (
            <span>
              {state.currentIndex + 1} / {state.totalQuestions}
            </span>
          )}
          <span>
            <Users /> {state.leaderboard.length}
          </span>
          <SoundToggle withMusic={withMusic} />
          {right}
        </div>
      </div>
      {inQuestion && (
        <QuestionDots total={state.totalQuestions} current={state.currentIndex} revealed={state.status === 'reveal'} />
      )}
    </div>
  )
}

function PlayerBubble({ player, index, showTeam = false }) {
  return (
    <motion.span
      layout
      initial={{ opacity: 0, scale: 0.4, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20, delay: Math.min(index * 0.02, 0.3) }}
    >
      <HeroAvatar player={player} size="sm" teamColor={showTeam ? teamOf(player.team).color : undefined} />
      {player.fullName}
    </motion.span>
  )
}

/* ------------------------------------------------------------------ host ------------- */

/** "🦁 Ali sahnaga chiqdi!" — a big pop-up for each student who joins while the host
 * screen is open (not for those already there when it loaded). */
function JoinAnnouncement({ players }) {
  const latest = players.reduce((a, b) => (!a || (b.joinedAt ?? 0) > (a.joinedAt ?? 0) ? b : a), null)
  const [initialId] = useState(latest?.playerId ?? null)
  const [dismissedId, setDismissedId] = useState(null)
  const visible = latest && latest.playerId !== initialId && latest.playerId !== dismissedId

  useEffect(() => {
    if (!visible) return undefined
    const id = setTimeout(() => setDismissedId(latest.playerId), 2600)
    return () => clearTimeout(id)
  }, [visible, latest?.playerId])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={latest.playerId}
          initial={{ opacity: 0, scale: 0.5, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: -20 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        >
          <div>
            <motion.div animate={{ rotate: [0, -12, 12, 0], scale: [1, 1.15, 1] }} transition={{ duration: 0.8 }}>
              <HeroAvatar player={latest} size="lg" />
            </motion.div>
            <div>
              <p>{latest.fullName}</p>
              <p>
                {heroName(latest.hero, latest.photoUrl, latest.playerId) ? `${heroName(latest.hero, latest.photoUrl, latest.playerId)} bo'lib ` : ''}
                sahnaga chiqdi! 🎉
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function HostLobby({ state, onStart, busy }) {
  const teams =
    state.mode === 'team'
      ? Array.from({ length: state.teamCount }, (_, team) => ({ team, members: state.leaderboard.filter((p) => p.team === team) }))
      : null

  return (
    <div>
      <JoinAnnouncement players={state.leaderboard} />
      <div>
        <motion.div
          animate={{ rotate: [0, -6, 6, 0] }}
          transition={{ repeat: Infinity, duration: 2.4 }}
        >
          <Gamepad2 />
        </motion.div>
        <h3>O'quvchilar qo'shilmoqda</h3>
        <p>
          O'quvchilar akkauntida <b>"O'yinlar"</b> bo'limini ochib, <b>"O'yinga qo'shilish"</b> tugmasini bosadi.
        </p>
      </div>

      <div>
        <span>
          <AnimatedNumber value={state.leaderboard.length} />
        </span>
        <span>
          o'quvchi
          <br />
          qo'shildi
        </span>
      </div>

      {teams ? (
        <div>
          {teams.map(({ team, members }) => (
            <div key={team}>
              <p>
                <span  style={{ background: teamOf(team).color }} />
                {teamOf(team).name}
                <span>{members.length}</span>
              </p>
              <div>
                <AnimatePresence>
                  {members.map((p, i) => (
                    <PlayerBubble key={p.playerId} player={p} index={i} showTeam={state.mode === 'team'} />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div>
          <AnimatePresence>
            {state.leaderboard.map((p, i) => (
              <PlayerBubble key={p.playerId} player={p} index={i} showTeam={state.mode === 'team'} />
            ))}
          </AnimatePresence>
          {state.leaderboard.length === 0 && (
            <span>
              <Loader2 /> Birinchi o'quvchini kutyapmiz…
            </span>
          )}
        </div>
      )}

      <motion.button
        type="button"
        onClick={onStart}
        disabled={busy || state.leaderboard.length === 0}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
      >
        <Play /> Boshlash
      </motion.button>
    </div>
  )
}

function RevealStats({ state }) {
  return (
    <div>
      <span>
        <CheckCircle2 /> {state.correctCount} / {state.leaderboard.length} to'g'ri
      </span>
      {state.fastest && (
        <span>
          <Zap />
          <HeroAvatar player={state.fastest} size="xs" />
          Eng tez: {state.fastest.fullName} • {state.fastest.seconds} s
        </span>
      )}
    </div>
  )
}

function HostQuestion({ state, offset, onReveal, onNext, busy }) {
  const revealed = state.status === 'reveal'
  const clock = useQuestionClock(state.questionStartedAt, state.durationSec, !revealed, offset)
  const isLast = state.currentIndex + 1 >= state.totalQuestions

  useSoundOnce(clock.phase === 'running' ? state.currentIndex : null, 'go')
  useSoundOnce(revealed ? state.currentIndex : null, 'reveal')

  if (!revealed && clock.phase === 'leadin') {
    return (
      <LeadIn secondsLeft={clock.leadInLeft} index={state.currentIndex} total={state.totalQuestions} isFinal={state.isFinalQuestion} />
    )
  }

  const answeredShare = state.leaderboard.length ? state.answeredCount / state.leaderboard.length : 0

  return (
    <div>
      <div>
        {revealed ? <RevealStats state={state} /> : <TimerBar secondsLeft={clock.secondsLeft} fraction={clock.fraction} />}
        {state.isFinalQuestion && (
          <p>
            <Zap /> 2× BALL
          </p>
        )}
        <QuestionCard question={state.question} large />
        <OptionTiles question={state.question} showCounts large />

        <div>
          <div>
            <p>
              <b>{state.answeredCount}</b> / {state.leaderboard.length} javob berdi
            </p>
            <div>
              <motion.div  animate={{ width: `${answeredShare * 100}%` }} />
            </div>
          </div>
          {revealed ? (
            <motion.button
              type="button"
              onClick={onNext}
              disabled={busy}
              whileTap={{ scale: 0.97 }}
            >
              {isLast ? (
                <>
                  <Trophy /> G'oliblar
                </>
              ) : (
                <>
                  Keyingi savol <ChevronRight />
                </>
              )}
            </motion.button>
          ) : (
            <button
              type="button"
              onClick={onReveal}
              disabled={busy}
            >
              <Eye /> Javobni ko'rsatish
            </button>
          )}
        </div>
      </div>

      <div>
        {state.mode === 'team' && (
          <StageCard>
            <p>Jamoalar</p>
            <TeamStandings teams={state.teams} />
          </StageCard>
        )}
        <StageCard>
          <p>
            <Trophy /> Reyting
          </p>
          <Leaderboard entries={state.leaderboard} limit={8} showTeams={state.mode === 'team'} />
        </StageCard>
      </div>
    </div>
  )
}

function FinalResults({ state, highlightStudentId }) {
  const winnerTeam = state.mode === 'team' ? state.teams[0] : null
  useSoundOnce(state.id, 'drumroll')
  useEffect(() => {
    const id = setTimeout(() => playSound('fanfare'), 1850)
    return () => clearTimeout(id)
  }, [state.id])

  return (
    <div>
      <Confetti />
      <div>
        <p>O'yin yakunlandi</p>
        <h3>G'oliblar 🎉</h3>
      </div>
      {winnerTeam && winnerTeam.score > 0 && (
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, type: 'spring' }}
          style={{ background: teamOf(winnerTeam.team).color }}
        >
          <p>G'olib jamoa</p>
          <p>
            {teamOf(winnerTeam.team).name} • {winnerTeam.score}
          </p>
        </motion.div>
      )}
      <Podium entries={state.leaderboard} />
      <div>
        <StageCard>
          <p>To'liq natijalar</p>
          <Leaderboard entries={state.leaderboard} limit={100} highlightStudentId={highlightStudentId} showTeams={state.mode === 'team'} />
        </StageCard>
        {state.mode === 'team' && (
          <StageCard>
            <p>Jamoalar</p>
            <TeamStandings teams={state.teams} />
          </StageCard>
        )}
      </div>
    </div>
  )
}

function HostView({ state, offset }) {
  const actions = useGameActions()
  const [start, starting] = useAction(() => actions.start(state.id))
  const [reveal, revealing] = useAction(() => actions.reveal(state.id))
  const [next, advancing] = useAction(() => actions.next(state.id))
  const [finish, finishing] = useAction(() => actions.finish(state.id))

  // A pop for every new student in the lobby.
  const playerCount = state.leaderboard.length
  const lastCount = useRef(playerCount)
  useEffect(() => {
    if (state.status === 'lobby' && playerCount > lastCount.current) playSound('join')
    lastCount.current = playerCount
  }, [playerCount, state.status])

  const hostClock = useQuestionClock(state.questionStartedAt, state.durationSec, state.status === 'question', offset)
  useMusic(
    state.status === 'lobby' ? 'lobby' : state.status === 'question' && hostClock.phase === 'running' ? 'tension' : null,
  )

  return (
    <GameStage>
      <ReactionLayer reactions={state.reactions} withSound />
      <StageHeader
        state={state}
        withMusic
        right={
          state.status !== 'finished' && (
            <button
              type="button"
              onClick={finish}
              disabled={finishing}
            >
              <Flag /> <span>Tugatish</span>
            </button>
          )
        }
      />
      {state.status === 'lobby' && <HostLobby state={state} onStart={start} busy={starting} />}
      {(state.status === 'question' || state.status === 'reveal') && state.question && (
        <HostQuestion state={state} offset={offset} onReveal={reveal} onNext={next} busy={revealing || advancing} />
      )}
      {state.status === 'finished' && <FinalResults state={state} />}
    </GameStage>
  )
}

/* ---------------------------------------------------------------- player ------------- */

function PlayerLobby({ state, onChangeHero, onReact }) {
  const me = state.me
  const team = me && state.mode === 'team' ? teamOf(me.team) : null
  const hero = heroName(me.hero, me.photoUrl, me.playerId)

  return (
    <div>
      <motion.div
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 13 }}
      >
        <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}>
          <HeroAvatar player={me} size="xl" teamColor={team?.color} />
        </motion.div>
      </motion.div>
      <div>
        <p>Siz o'yindasiz! 🎉</p>
        <p>
          {me.fullName}
          {hero && (
            <>
              {' '}
              • <b>{hero}</b>
            </>
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={onChangeHero}
      >
        Avatarni almashtirish
      </button>
      {team && (
        <span  style={{ background: team.color }}>
          {team.name}
        </span>
      )}
      <div>
        <div>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              animate={{ y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.15 }}
            />
          ))}
        </div>
        <p>Ustoz o'yinni boshlashini kuting • {state.leaderboard.length} o'quvchi</p>
      </div>
      <div>
        <p>Kutayotganlarga reaksiya yuboring</p>
        <ReactionBar onReact={onReact} />
      </div>
    </div>
  )
}

function RankLine({ me }) {
  const delta = me.prevRank ? me.prevRank - me.rank : 0
  return (
    <p>
      <span>
        <b>{me.rank}</b>-o'rin
      </span>
      {delta !== 0 && (
        <span
        >
          {delta > 0 ? <ArrowUp /> : <ArrowDown />}
          {Math.abs(delta)}
        </span>
      )}
      <span>•</span>
      <span>
        <AnimatedNumber value={me.score} /> ball
      </span>
    </p>
  )
}

function PlayerReveal({ state, onReact }) {
  const { me, question } = state
  const answer = me?.answer
  const correct = !!answer?.correct
  const outcome = !answer ? 'none' : correct ? 'correct' : 'wrong'
  const onFire = outcome === 'correct' && me.streak >= 3
  const shielded = outcome === 'wrong' && me?.boost === 'shield'

  const climbed = me?.prevRank && me.prevRank > me.rank
  const sound = outcome === 'correct' ? 'correct' : outcome === 'wrong' ? 'wrong' : null
  useSoundOnce(`${state.currentIndex}`, sound)
  useEffect(() => {
    if (!onFire && !shielded) return undefined
    const id = setTimeout(() => playSound(onFire ? 'fire' : 'shield'), 900)
    return () => clearTimeout(id)
  }, [onFire, shielded, state.currentIndex])
  useEffect(() => {
    if (!climbed) return undefined
    const id = setTimeout(() => playSound('climb'), 700)
    return () => clearTimeout(id)
  }, [climbed, state.currentIndex])

  return (
    <motion.div key={`reveal-${state.currentIndex}`} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
      {outcome === 'correct' && <Confetti />}
      <div
      >
        <div>
          <motion.div
            animate={
              outcome === 'correct'
                ? { y: [0, -24, 0, -12, 0], rotate: [0, -8, 8, 0] }
                : { x: [0, -10, 10, -6, 6, 0] }
            }
            transition={{ duration: 0.9 }}
          >
            {me && <HeroAvatar player={me} size="lg" />}
          </motion.div>
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 300 }}
          >
            {outcome === 'correct' ? (
              <CheckCircle2  strokeWidth={2.5} />
            ) : outcome === 'wrong' ? (
              <XCircle  strokeWidth={2.5} />
            ) : (
              <Timer  strokeWidth={2.5} />
            )}
          </motion.span>
        </div>
        <p>
          {outcome === 'correct' ? "To'g'ri!" : outcome === 'wrong' ? "Noto'g'ri" : 'Vaqt tugadi'}
        </p>
        {outcome === 'correct' && (
          <motion.p initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
            +<AnimatedNumber value={answer.points} />
            {me.boost === 'double' && (
              <span>2× BOOST</span>
            )}
          </motion.p>
        )}
        {onFire && <OnFireBanner streak={me.streak} />}
        {shielded && (
          <motion.p
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.6, type: 'spring' }}
          >
            🛡️ Qalqon seriyangizni saqlab qoldi!
          </motion.p>
        )}
        {outcome === 'correct' && me.streak === 2 && (
          <motion.p
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.4, type: 'spring' }}
          >
            <Flame /> {me.streak} ta ketma-ket!
          </motion.p>
        )}
        {outcome !== 'correct' && (
          <p>
            To'g'ri javob: <b>{OPTION_STYLES[question.correctIndex]?.letter}</b> — {question.options[question.correctIndex]}
          </p>
        )}
        {outcome !== 'correct' && <p>Keyingi savolda albatta topasiz — davom eting! 💪</p>}
        {me && <RankLine me={me} />}
      </div>
      <OptionTiles question={question} selectedIndex={answer?.selectedIndex ?? null} showCounts />
      <ReactionBar onReact={onReact} />
    </motion.div>
  )
}

function PlayerQuestion({ state, offset, onAnswer, onFifty }) {
  const { me, question } = state
  const [armedPick, setArmedPick] = useState(null)
  const armed = armedPick?.questionIndex === state.currentIndex ? armedPick.boost : null
  const [fiftyBusy, setFiftyBusy] = useState(false)
  const hidden = me?.fiftyHidden ?? []
  const clock = useQuestionClock(state.questionStartedAt, state.durationSec, true, offset)

  // Optimistic pick, tagged with its question so it doesn't leak into the next one.
  const [pendingPick, setPendingPick] = useState(null)
  const pending = pendingPick?.questionIndex === state.currentIndex ? pendingPick.index : null
  const selected = me?.answer?.selectedIndex ?? pending
  const answered = selected !== null && selected !== undefined
  const timeUp = clock.phase === 'over'

  useSoundOnce(clock.phase === 'running' ? state.currentIndex : null, 'go')
  useSoundOnce(timeUp && !answered ? state.currentIndex : null, 'timeUp')

  const pick = async (index) => {
    if (answered || clock.phase !== 'running') return
    setPendingPick({ index, questionIndex: state.currentIndex })
    playSound('lock')
    try {
      await onAnswer(index, armed)
    } catch (err) {
      setPendingPick(null)
      toast.error(err.data ?? 'Javob yuborilmadi')
    }
  }

  if (clock.phase === 'leadin') {
    return <LeadIn secondsLeft={clock.leadInLeft} index={state.currentIndex} total={state.totalQuestions} isFinal={state.isFinalQuestion} />
  }

  return (
    <motion.div key={`q-${state.currentIndex}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      {!answered && !timeUp && <TimerBar secondsLeft={clock.secondsLeft} fraction={clock.fraction} compact />}
      {state.isFinalQuestion && (
        <p>
          <Zap /> OXIRGI SAVOL — 2× BALL
        </p>
      )}
      <QuestionCard question={question} />
      {!answered && !timeUp && me?.powerUps && (
        <PowerUpBar
          available={me.powerUps}
          armed={armed}
          fiftyUsedNow={hidden.length > 0}
          busy={fiftyBusy}
          onArm={(boost) => {
            if (boost) playSound('powerUp')
            setArmedPick(boost ? { boost, questionIndex: state.currentIndex } : null)
          }}
          onFifty={async () => {
            if (!me.powerUps.fifty || fiftyBusy) return
            setFiftyBusy(true)
            try {
              await onFifty()
              playSound('zap')
            } catch (err) {
              toast.error(err.data ?? 'Ishlamadi')
            } finally {
              setFiftyBusy(false)
            }
          }}
        />
      )}
      {answered ? (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
        >
          <span
          >
            {OPTION_STYLES[selected].letter}
          </span>
          <p>Javob qabul qilindi!</p>
          {me?.boost === 'double' && <p>⚡ 2× ball faol</p>}
          {me?.boost === 'shield' && <p>🛡️ Qalqon faol</p>}
          <p>
            <Loader2 /> Boshqalarni kutyapmiz…
          </p>
        </motion.div>
      ) : timeUp ? (
        <div>Vaqt tugadi ⏰</div>
      ) : (
        <OptionTiles question={question} onSelect={pick} hiddenIndices={hidden} />
      )}
    </motion.div>
  )
}

function PlayerFinished({ state, onReact }) {
  const me = state.me
  return (
    <div>
      {me && (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
        >
          <motion.div
            animate={me.rank <= 3 ? { y: [0, -10, 0] } : undefined}
            transition={{ repeat: Infinity, duration: 1.4 }}
          >
            <HeroAvatar player={me} size="lg" />
          </motion.div>
          <p>Sizning natijangiz</p>
          <p>{me.rank}-o'rin</p>
          <p>
            {me.score} ball • {me.correctCount}/{state.totalQuestions} to'g'ri javob
          </p>
          <p>
            {me.rank <= 3 ? 'Ajoyib! Siz eng yaxshilar qatoridasiz 🏆' : "Zo'r harakat! Keyingi o'yinda yanada yuqoriga 🚀"}
          </p>
        </motion.div>
      )}
      <FinalResults state={state} highlightStudentId={me?.studentId} />
      {me && <ReactionBar onReact={onReact} />}
    </div>
  )
}

/** Hero selection → join. Shown before a student is in the game, and again in the lobby
 * when they want a different hero. */
function JoinWithHero({ state, onJoined }) {
  const actions = useGameActions()
  const takenBy = new Map(
    state.leaderboard
      .filter((p) => p.hero && p.studentId !== state.me?.studentId)
      .map((p) => [p.hero, p.fullName.split(' ')[0]]),
  )
  const photoUrl = state.myPhotoUrl
  const available = (id) => id && (id === PHOTO_HERO_ID ? !!photoUrl : !takenBy.has(id))
  const preferred = [state.me?.hero, readLastHero(), PHOTO_HERO_ID].find(available) ?? null
  const [picked, setPicked] = useState(null)
  const selected = available(picked) ? picked : preferred

  const [join, joining] = useAction(async () => {
    await actions.join(state.id, selected)
    saveLastHero(selected)
    playSound('join')
    onJoined?.()
  })

  return (
    <HeroPicker
      selected={selected}
      onSelect={setPicked}
      takenBy={takenBy}
      onConfirm={join}
      busy={joining}
      confirmLabel={state.me ? 'Saqlash' : "O'yinga kirish"}
      photoUrl={photoUrl}
    />
  )
}

function PlayerView({ state, offset }) {
  const actions = useGameActions()
  const [changingHero, setChangingHero] = useState(false)

  const me = state.me
  const team = me && state.mode === 'team' ? teamOf(me.team) : null
  const picking = state.status !== 'finished' && (!me || (changingHero && state.status === 'lobby'))
  const onReact = (emoji) => actions.react(state.id, emoji).catch(() => {})

  return (
    <GameStage>
      <ReactionLayer reactions={state.reactions} />
      <StageHeader
        state={state}
        right={
          me && (
            <span
              style={{ background: team?.color ?? 'rgba(255,255,255,0.95)', color: team ? '#fff' : '#2563eb' }}
            >
              <HeroAvatar player={me} size="xs" />
              <AnimatedNumber value={me.score} />
            </span>
          )
        }
      />
      {picking ? (
        <JoinWithHero state={state} onJoined={() => setChangingHero(false)} />
      ) : (
        <>
          {state.status === 'lobby' && (
            <PlayerLobby state={state} onChangeHero={() => setChangingHero(true)} onReact={onReact} />
          )}
          {state.status === 'question' && state.question && (
            <PlayerQuestion
              state={state}
              offset={offset}
              onAnswer={(index, boost) => actions.answer(state.id, state.currentIndex, index, boost)}
              onFifty={() => actions.fiftyFifty(state.id, state.currentIndex)}
            />
          )}
          {state.status === 'reveal' && state.question && <PlayerReveal state={state} onReact={onReact} />}
        </>
      )}
      {state.status === 'finished' && <PlayerFinished state={state} onReact={onReact} />}
    </GameStage>
  )
}

export function GamePage() {
  const { gameId } = useParams()
  const state = useGameState(gameId)
  const offset = useServerClockOffset()

  useEffect(() => {
    const unlock = unlockAudio()
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  if (state === undefined) {
    return (
      <div>
        <Loader2 />
      </div>
    )
  }
  if (!state) {
    return <EmptyState icon={Gamepad2} title="O'yin topilmadi" description="Bu o'yin o'chirilgan yoki mavjud emas." />
  }

  return state.viewerRole === 'host' ? <HostView state={state} offset={offset} /> : <PlayerView state={state} offset={offset} />
}
