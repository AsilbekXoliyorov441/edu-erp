import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { BookOpen, Calculator, Check, Flame, HardHat, Loader2, Sparkles, X } from 'lucide-react'
import { CodeBlock } from '@/shared/ui/code-block'
import { playSound } from '@/shared/lib/sound/gameSounds'
import { useTownActions, useTownQuiz } from '@/entities/town/model/store'
import { LEARN, PLOT_BY_ID, formatMoney } from '@/shared/config/town'
import { OPTION_STYLES } from '@/pages/GamePage/gameTheme'

const THEMES = {
  library: { title: 'Kutubxona', icon: BookOpen },
  build: { title: 'Qurilish imtihoni', icon: HardHat },
  collect: { title: 'Hisobchi savoli', icon: Calculator },
}


function Progress({ total }) {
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

function FinalScreen({ final, onClose, onAgain, onLibrary }) {
  const { kind, result, plotNumber } = final
  const passed = result.status === 'passed'
  const failed = result.status === 'failed'
  return (
    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
      <motion.div
        animate={passed || kind === 'library' ? { rotate: [0, -8, 8, 0], scale: [1, 1.15, 1] } : { x: [0, -8, 8, -4, 4, 0] }}
        transition={{ duration: 0.8 }}
      >
        {kind === 'library' ? '📚' : passed ? '🏗️' : '😅'}
      </motion.div>
      {kind === 'library' && (
        <>
          <h3>Barakalla!</h3>
          <p>
            {result.correctTotal} / {result.total} to'g'ri javob
          </p>
          <p>+{formatMoney(result.earned)}</p>
        </>
      )}
      {passed && (
        <>
          <h3>Imtihondan o'tdingiz! 🎉</h3>
          <p>
            {result.correctTotal} / {result.total} to'g'ri •{' '}
            {result.built ? `Hovli №${plotNumber}: bino endi ${result.built} qavatli!` : 'Lekin qurilish uchun pul yetmadi'}
          </p>
        </>
      )}
      {failed && (
        <>
          <h3>Bu safar o'tmadi</h3>
          <p>
            {result.correctTotal} ta to'g'ri, kamida {result.need} ta kerak edi. Kutubxonada mashq qiling va{' '}
            {Math.round(LEARN.FAIL_COOLDOWN_MS / 1000)} soniyadan keyin qayta urinib ko'ring — pulingiz joyida!
          </p>
        </>
      )}
      <div>
        {kind === 'library' && (
          <button type="button" onClick={onAgain}>
            📚 Yana o'qish
          </button>
        )}
        {failed && (
          <button type="button" onClick={onLibrary}>
            📚 Kutubxonada mashq qilish
          </button>
        )}
        <button type="button" onClick={onClose}>
          {passed && result.built ? "Uyni ko'rish" : 'Yopish'}
        </button>
      </div>
    </motion.div>
  )
}

/** Library sessions and building exams. Lives over the town; opens whenever a session is
 * active (or its result is still being shown). */
export function QuizModal({ onBuilt }) {
  const quiz = useTownQuiz()
  const actions = useTownActions()
  const [feedback, setFeedback] = useState(null) // { snapshot, selected, result }
  const [final, setFinal] = useState(null)
  const [results, setResults] = useState({ id: null, list: [] })
  const [busy, setBusy] = useState(false)

  const view = feedback?.snapshot ?? quiz
  const open = !!(quiz || feedback || final)
  const list = results.id === view?.id ? results.list : []

  const answer = async (i) => {
    if (busy || feedback || !quiz?.question) return
    setBusy(true)
    playSound('lock')
    try {
      const result = await actions.quizAnswer(quiz.id, quiz.index, i)
      const nextList = [...list]
      nextList[quiz.index] = result.correct
      setResults({ id: quiz.id, list: nextList })
      setFeedback({ snapshot: quiz, selected: i, result })
      playSound(result.correct ? 'correct' : 'wrong')
      if (result.correct && result.reward) setTimeout(() => playSound('cash'), 350)
    } catch (err) {
      toast.error(err?.data ?? 'Javob yuborilmadi')
    } finally {
      setBusy(false)
    }
  }

  const next = () => {
    const r = feedback.result
    if (r.status !== 'active' && feedback.snapshot.kind === 'collect') {
      playSound('cash')
      toast.success(r.correct ? `💰 +${formatMoney(r.collected)} daromad yig'ildi!` : `💰 +${formatMoney(r.collected)} (xato javob — yarmi)`)
      setFeedback(null)
      return
    }
    if (r.status !== 'active') {
      const plotId = feedback.snapshot.plotId
      setFinal({ kind: feedback.snapshot.kind, result: r, plotId, plotNumber: plotId ? PLOT_BY_ID[plotId]?.number : null })
      if (r.status === 'passed') {
        playSound('build')
        setTimeout(() => playSound('fanfare'), 900)
      }
    }
    setFeedback(null)
  }

  const start = async (kind, plotId) => {
    try {
      setFinal(null)
      await actions.quizStart(kind, plotId)
    } catch (err) {
      toast.error(err?.data ?? 'Boshlab bo\'lmadi')
    }
  }

  const close = async () => {
    if (final?.result.built && final.plotId) onBuilt?.(final.plotId)
    setFinal(null)
    setFeedback(null)
    if (quiz) await actions.quizCancel().catch(() => {})
  }

  if (!open) return null
  const kind = final?.kind ?? view?.kind ?? 'library'
  const isBuild = kind === 'build'
  const theme = THEMES[kind] ?? THEMES.library
  const q = view?.question

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div
        initial={{ scale: 0.94, y: 16 }}
        animate={{ scale: 1, y: 0 }}
      >
        <div>
          <p>
            <theme.icon />
            {theme.title}
          </p>
          <div>
            {view && !final && (
              <span>
                {isBuild
                  ? `${view.correct + (feedback?.result.correct ? 1 : 0)} / ${view.need} kerak`
                  : kind === 'collect'
                        ? 'Daromad yig\'ish'
                      : `+${formatMoney(feedback?.result.earned ?? view.earned)}`}
              </span>
            )}
            <button type="button" onClick={close} aria-label="Yopish">
              <X />
            </button>
          </div>
        </div>

        {final ? (
          <FinalScreen final={final} onClose={close} onAgain={() => start(final.kind)} onLibrary={() => start('library')} />
        ) : !view ? (
          <div>
            <Loader2 />
          </div>
        ) : (
          <div>
            <Progress total={view.total} index={view.index} results={list} />
            <div>
              <span>
                {view.index + 1}-savol / {view.total}
              </span>
              {q?.topic && <span>📘 {q.topic}</span>}
              {kind === 'library' && (
                <span>
                  {view.isNew ? `✨ Yangi savol • ${formatMoney(LEARN.NEW_REWARD)}` : `Takror • ${formatMoney(LEARN.REPEAT_REWARD)}`}
                </span>
              )}
              {view.streak >= 2 && !feedback && (
                <span>
                  <Flame /> {view.streak} ketma-ket
                </span>
              )}
            </div>

            {q && (
              <div>
                {q.isCode ? (
                  <div>
                    <CodeBlock code={q.text} />
                  </div>
                ) : (
                  <p>{q.text}</p>
                )}
                {q.imageUrl && <img src={q.imageUrl} alt="" />}
              </div>
            )}

            <div>
              {q?.options.map((opt, i) => {
                const st = OPTION_STYLES[i]
                const isCorrect = feedback && i === feedback.result.correctIndex
                const isPicked = feedback && i === feedback.selected
                const dim = feedback && !isCorrect && !isPicked
                return (
                  <motion.button
                    key={`${view.index}-${i}`}
                    type="button"
                    disabled={!!feedback || busy}
                    onClick={() => answer(i)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: dim ? 0.35 : 1, y: 0, scale: isCorrect ? 1.02 : 1 }}
                    transition={{ delay: feedback ? 0 : i * 0.05 }}
                    whileHover={!feedback ? { y: -3 } : undefined}
                    whileTap={!feedback ? { scale: 0.96 } : undefined}
                  >
                    <span>{st.letter}</span>
                    <span>{opt}</span>
                    {isCorrect && (
                      <span>
                        <Check  strokeWidth={3} />
                      </span>
                    )}
                    {isPicked && !isCorrect && (
                      <span>
                        <X  strokeWidth={3} />
                      </span>
                    )}
                  </motion.button>
                )
              })}
            </div>

            <AnimatePresence>
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div>
                    <p>{feedback.result.correct ? "To'g'ri! 🎉" : "Noto'g'ri 😕"}</p>
                    <p>
                      {feedback.result.correct && kind === 'collect'
                          ? `+${formatMoney(feedback.result.collected)} hisobingizga`
                        : feedback.result.correct
                        ? feedback.result.reward
                          ? `+${formatMoney(feedback.result.reward)}${feedback.result.streak >= 2 ? ` • ${feedback.result.streak} ketma-ket bonus!` : ''}`
                          : 'Imtihon davom etmoqda'
                        : `To'g'ri javob: ${OPTION_STYLES[feedback.result.correctIndex]?.letter} — eslab qoling!`}
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    onClick={next}
                    whileTap={{ scale: 0.96 }}
                    autoFocus
                  >
                    {feedback.result.status === 'active' ? 'Keyingi savol →' : (
                      <>
                        <Sparkles /> Natija
                      </>
                    )}
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}
