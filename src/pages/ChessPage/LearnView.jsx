import { useState } from 'react'
import { Chess } from 'chess.js'
import { ChevronLeft, ChevronRight, Lightbulb, ListChecks, RotateCw, Star } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { Board2D, BoardArea, PieceSvg } from './Board2D'
import { ActionMenu, CARD, GOLD } from './chessUi'
import { SECTIONS, TIPS } from './learnData'

const FILES = 'abcdefgh'
const PROGRESS_KEY = 'chess-learn-v1'

/** Stars earned per lesson (0–3), kept on this device. */
function readProgress() {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}')
  } catch {
    return {}
  }
}
function saveStars(id, stars) {
  const p = readProgress()
  if ((p[id] ?? 0) >= stars) return p
  const next = { ...p, [id]: stars }
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(next))
  return next
}

const ALL = SECTIONS.flatMap((s) => s.lessons)

/** The "learn" tab: sections of lessons, the lesson player, and tips. */
export function LearnView({ menuSlot }) {
  const [progress, setProgress] = useState(readProgress)
  const [openId, setOpenId] = useState(null)
  const [view, setView] = useState('lessons')

  const lesson = ALL.find((l) => l.id === openId)
  if (lesson) {
    const idx = ALL.indexOf(lesson)
    const next = ALL[idx + 1]
    return (
      <LessonPlayer
        key={lesson.id}
        lesson={lesson}
        menuSlot={menuSlot}
        onBack={() => setOpenId(null)}
        onNext={next ? () => setOpenId(next.id) : null}
        onDone={(stars) => setProgress(saveStars(lesson.id, stars))}
      />
    )
  }

  const earned = ALL.reduce((n, l) => n + (progress[l.id] ?? 0), 0)
  const total = ALL.length * 3

  return (
    <div className="-mx-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 pb-2">
      <div className={cn(CARD, 'flex items-center gap-4 p-4')}>
        <div className={cn(GOLD, 'flex size-12 shrink-0 items-center justify-center rounded-[16px]')}>
          <Star className="size-6" fill="currentColor" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-bold text-white">Shaxmat maktabi</div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#0f1322]">
            <div className={cn(GOLD, 'h-full rounded-full transition-all')} style={{ width: `${(earned / total) * 100}%` }} />
          </div>
        </div>
        <div className="text-right text-sm font-bold text-[#f5b82e] tabular-nums">
          {earned}/{total} ⭐
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-[16px] border border-white/[0.06] bg-[#0f1322] p-1">
        {[
          { id: 'lessons', label: 'Darslar' },
          { id: 'tips', label: 'Maslahatlar' },
        ].map((t) => (
          <button key={t.id} type="button" onClick={() => setView(t.id)} className={cn('h-10 rounded-[12px] text-sm font-semibold', view === t.id ? GOLD : 'text-[#a4abc2]')}>
            {t.label}
          </button>
        ))}
      </div>

      {view === 'tips' ? (
        <div className="flex flex-col gap-2">
          {TIPS.map((t) => (
            <div key={t.title} className={cn(CARD, 'flex gap-3 rounded-[18px] p-4')}>
              <span className="text-2xl leading-none">{t.emoji}</span>
              <div>
                <div className="text-[15px] font-bold text-white">
                  <PieceText>{t.title}</PieceText>
                </div>
                <div className="mt-1 text-[13.5px] leading-[1.8] text-[#aab2c8]">
                  <PieceText>{t.text}</PieceText>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        SECTIONS.map((section, si) => (
          <div key={section.id} className={cn(CARD, 'p-4')}>
            <div className="mb-3">
              <div className="text-[15px] font-bold text-white">
                {si + 1}. {section.title}
              </div>
              <div className="text-xs text-[#8a93ad]">{section.subtitle}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {section.lessons.map((l) => {
                const stars = progress[l.id] ?? 0
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setOpenId(l.id)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-[16px] border p-2.5 text-left transition active:scale-[.98]',
                      stars > 0 ? 'border-[#f5b82e]/30 bg-[#f5b82e]/[0.07]' : 'border-white/[0.06] bg-[#0f1322] hover:bg-[#161b2e]',
                    )}
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#c3c7d3]">
                      <PieceSvg type={l.type ?? l.icon} color="w" className="size-9" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-white">{l.title}</span>
                      <span className="mt-0.5 flex gap-0.5">
                        {[1, 2, 3].map((n) => (
                          <Star key={n} className={cn('size-3', n <= stars ? 'text-[#f5b82e]' : 'text-[#3a4260]')} fill="currentColor" />
                        ))}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ))
      )}
    </div>
  )
}

/** Squares a lone piece can reach from `from` on an empty board. */
function reach(type, from) {
  const f = FILES.indexOf(from[0])
  const r = Number(from[1]) - 1
  const out = []
  const add = (ff, rr) => ff >= 0 && ff < 8 && rr >= 0 && rr < 8 && out.push(`${FILES[ff]}${rr + 1}`)
  const ray = (df, dr) => {
    for (let i = 1; i < 8; i++) add(f + df * i, r + dr * i)
  }
  if (type === 'r' || type === 'q') [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => ray(a, b))
  if (type === 'b' || type === 'q') [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => ray(a, b))
  if (type === 'n') [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([a, b]) => add(f + a, r + b))
  if (type === 'k') [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => add(f + a, r + b))
  if (type === 'p') {
    add(f, r + 1)
    if (r === 1) add(f, r + 2)
  }
  return out
}

function boardWith(pieces) {
  const rows = Array.from({ length: 8 }, () => Array(8).fill(null))
  for (const p of pieces) rows[8 - Number(p.square[1])][FILES.indexOf(p.square[0])] = p
  return rows
}

const sanBare = (s) => s.replace(/[+#]/g, '')

const PIECE_WORDS = { ruh: 'r', fil: 'f', farzin: 'q', ot: 'n', shoh: 'k', piyoda: 'p' }
const PIECE_RE = /(^|[^\p{L}‘'])((ruh|fil|farzin|ot|shoh|piyoda)[\p{L}‘']*)/giu

/** Text where every piece name ("Ot", "farzinga", "piyodani"…) gets the piece's picture next
 * to it, so beginners don't mix the pieces up. */
export function PieceText({ children }) {
  const text = String(children)
  const out = []
  let last = 0
  for (const m of text.matchAll(PIECE_RE)) {
    const start = m.index + m[1].length
    out.push(text.slice(last, start))
    const type = PIECE_WORDS[m[3].toLowerCase()]
    out.push(
      <span key={start} className="whitespace-nowrap">
        <span className="mx-[1px] inline-flex size-[1.45em] translate-y-[0.3em] items-center justify-center rounded-[5px] bg-[#c3c7d3] align-baseline">
          <PieceSvg type={type === 'f' ? 'b' : type} color="w" className="size-[1.35em]" />
        </span>{' '}
        {m[2]}
      </span>,
    )
    last = start + m[2].length
  }
  out.push(text.slice(last))
  return <>{out}</>
}

function LessonPlayer({ lesson, menuSlot, onBack, onNext, onDone }) {
  const isStars = lesson.kind === 'stars'
  const [run, setRun] = useState(0)
  return isStars ? (
    <StarLesson key={run} lesson={lesson} menuSlot={menuSlot} onBack={onBack} onNext={onNext} onDone={onDone} onRetry={() => setRun((n) => n + 1)} />
  ) : (
    <PuzzleLesson key={run} lesson={lesson} menuSlot={menuSlot} onBack={onBack} onNext={onNext} onDone={onDone} onRetry={() => setRun((n) => n + 1)} />
  )
}

function LessonHeader({ lesson, onBack }) {
  return (
    <div className={cn(CARD, 'flex shrink-0 items-start gap-3 rounded-[18px] px-3 py-2.5')}>
      <button type="button" aria-label="Darslar" onClick={onBack} className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-[#262d45] text-white">
        <ChevronLeft className="size-5" />
      </button>
      <div className="min-w-0">
        <div className="text-[15px] font-bold text-white">
          <PieceText>{lesson.title}</PieceText>
        </div>
        <div className="text-[12.5px] leading-[1.7] text-[#aab2c8]">
          <PieceText>{lesson.text}</PieceText>
        </div>
      </div>
    </div>
  )
}

function Footer({ children }) {
  return <div className={cn(CARD, 'flex min-h-[58px] shrink-0 items-center gap-3 rounded-[18px] px-3 py-2')}>{children}</div>
}

function Done({ stars, onRetry, onNext, onBack }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center rounded-[18px] bg-[#0b0f1c]/70 p-6 backdrop-blur-[3px]">
      <div className={cn(CARD, 'w-full max-w-[300px] p-6 text-center')}>
        <div className="mb-2 flex justify-center gap-1">
          {[1, 2, 3].map((n) => (
            <Star key={n} className={cn('size-9', n <= stars ? 'text-[#f5b82e]' : 'text-[#3a4260]')} fill="currentColor" />
          ))}
        </div>
        <div className="text-xl font-bold text-white">{stars === 3 ? 'Ajoyib! 🎉' : 'Bajarildi!'}</div>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onRetry} className="h-11 flex-1 rounded-[14px] bg-[#262d45] text-sm font-semibold text-white">
            Qayta
          </button>
          <button type="button" onClick={onNext ?? onBack} className={cn(GOLD, 'flex h-11 flex-[1.4] items-center justify-center gap-1 rounded-[14px] text-sm font-bold')}>
            {onNext ? 'Keyingisi' : 'Darslar'} <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

function StarLesson({ lesson, menuSlot, onBack, onNext, onDone, onRetry }) {
  const [square, setSquare] = useState(lesson.start)
  const [stars, setStars] = useState(lesson.stars)
  const [moves, setMoves] = useState(0)
  const [selected, setSelected] = useState(lesson.start)
  const done = stars.length === 0
  const earned = moves <= lesson.par ? 3 : moves <= lesson.par + 2 ? 2 : 1
  const targets = selected && !done ? reach(lesson.type, square) : []

  const onSquare = (sq) => {
    if (done) return
    if (sq === square) return setSelected(square)
    if (!targets.includes(sq)) return
    const left = stars.filter((s) => s !== sq)
    setSquare(sq)
    setSelected(sq)
    setMoves((m) => m + 1)
    setStars(left)
    if (left.length === 0) onDone(moves + 1 <= lesson.par ? 3 : moves + 1 <= lesson.par + 2 ? 2 : 1)
  }

  return (
    <>
      <ActionMenu slot={menuSlot} actions={[{ id: 'retry', icon: RotateCw, label: 'Qaytadan', onClick: onRetry }, { id: 'list', icon: ListChecks, label: 'Darslar ro‘yxati', onClick: onBack }]} />
      <BoardArea
        flipped={false}
        reserve={178}
        top={<LessonHeader lesson={lesson} onBack={onBack} />}
        bottom={
          <Footer>
            <span className="text-sm text-[#aab2c8]">
              Yurishlar: <b className="text-white tabular-nums">{moves}</b> <span className="text-[#6f7894]">/ {lesson.par} ta ⭐⭐⭐ uchun</span>
            </span>
            <span className="ml-auto text-sm font-bold text-[#f5b82e]">{lesson.stars.length - stars.length}/{lesson.stars.length} ⭐</span>
          </Footer>
        }
        overlay={done && <Done stars={earned} onRetry={onRetry} onNext={onNext} onBack={onBack} />}
      >
        <Board2D board={boardWith([{ square, type: lesson.type, color: 'w' }])} flipped={false} selected={selected} targets={targets} marks={stars} onSquare={onSquare} />
      </BoardArea>
    </>
  )
}

function PuzzleLesson({ lesson, menuSlot, onBack, onNext, onDone, onRetry }) {
  const [game] = useState(() => new Chess(lesson.fen))
  const [, setTick] = useState(0)
  const [step, setStep] = useState(0)
  const [selected, setSelected] = useState(null)
  const [lastMove, setLastMove] = useState(null)
  const [hint, setHint] = useState(null)
  const [mistakes, setMistakes] = useState(0)
  const [hinted, setHinted] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [done, setDone] = useState(false)
  const refresh = () => setTick((t) => t + 1)

  const earned = Math.max(1, 3 - mistakes - (hinted ? 1 : 0))
  const targets = selected && !done ? game.moves({ square: selected, verbose: true }).map((m) => m.to) : []
  const checkSquare = game.inCheck() ? game.board().flat().find((p) => p && p.type === 'k' && p.color === game.turn())?.square : null

  const finish = () => {
    setDone(true)
    onDone(earned)
  }

  const onSquare = (sq) => {
    if (done) return
    if (selected && targets.includes(sq)) {
      const m = game.move({ from: selected, to: sq, promotion: 'q' })
      setSelected(null)
      setHint(null)
      const expected = lesson.line[step]
      const right = lesson.goal === 'mate' ? game.isCheckmate() : sanBare(m.san) === sanBare(expected)
      if (!right) {
        game.undo()
        setMistakes((n) => n + 1)
        setFeedback({ ok: false, text: 'Bu yurish emas. Yana o‘ylab ko‘ring 🤔' })
        refresh()
        return
      }
      setLastMove({ from: m.from, to: m.to })
      setFeedback({ ok: true, text: game.isCheckmate() ? 'Mat! Zo‘r 👏' : 'To‘g‘ri! 👍' })
      refresh()
      const reply = lesson.line[step + 1]
      if (lesson.goal === 'mate' || !reply) return finish()
      // The opponent answers, then it's your turn again.
      setTimeout(() => {
        const r = game.move(reply)
        setLastMove({ from: r.from, to: r.to })
        setStep(step + 2)
        refresh()
      }, 600)
      return
    }
    const piece = game.get(sq)
    setSelected(piece && piece.color === game.turn() ? sq : null)
  }

  const showHint = () => {
    const m = new Chess(game.fen()).move(lesson.line[step])
    setHint({ from: m.from, to: m.to })
    setHinted(true)
  }

  return (
    <>
      <ActionMenu
        slot={menuSlot}
        actions={[
          { id: 'hint', icon: Lightbulb, label: 'Maslahat', onClick: showHint, disabled: done, primary: true },
          { id: 'retry', icon: RotateCw, label: 'Qaytadan', onClick: onRetry },
          { id: 'list', icon: ListChecks, label: 'Darslar ro‘yxati', onClick: onBack },
        ]}
      />
      <BoardArea
        flipped={false}
        reserve={178}
        top={<LessonHeader lesson={lesson} onBack={onBack} />}
        bottom={
          <Footer>
            <span className={cn('min-w-0 flex-1 truncate text-sm font-semibold', !feedback ? 'text-[#aab2c8]' : feedback.ok ? 'text-[#34c759]' : 'text-[#ff6b61]')}>
              {feedback?.text ?? (game.turn() === 'w' ? 'Sizning navbatingiz' : 'Raqib o‘ylayapti…')}
            </span>
            <button type="button" onClick={showHint} disabled={done} className="flex h-10 shrink-0 items-center gap-1.5 rounded-[13px] bg-[#262d45] px-3 text-[13px] font-semibold text-white disabled:opacity-40">
              <Lightbulb className="size-4 text-[#f5b82e]" /> Maslahat
            </button>
          </Footer>
        }
        overlay={done && <Done stars={earned} onRetry={onRetry} onNext={onNext} onBack={onBack} />}
      >
        <Board2D board={game.board()} flipped={false} selected={selected} targets={targets} lastMove={lastMove} checkSquare={checkSquare} hint={hint} onSquare={onSquare} />
      </BoardArea>
    </>
  )
}
