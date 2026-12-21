import { useEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/utils'
import { FX_SLOW } from './chessLogic'

/** Phones and tablets: skip the costliest effect layers (blur, glow shadows, blend modes). */
const LITE = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
import { HeroPieceImg } from './heroPieces'
import { playMoveSound, primeAudio } from './chessSounds'
import { usePieceTheme } from './pieceTheme'

const FILES = 'abcdefgh'
// Ivory and ebony, each square softly lit from the top left.
const SQUARE_LIGHT = 'linear-gradient(135deg, #f3e2c3 0%, #eed8b2 100%)'
const SQUARE_DARK = 'linear-gradient(135deg, #9a6a44 0%, #8a5c38 100%)'

/** Fine marble veining laid over the squares (under the pieces). */
/* Marble veins over the board. Drawn live, the noise filter was redone on every move and made
 * phones stutter; as an image it is rasterised once and only composited after that. */
const MARBLE_URL = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><filter id="m" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves="4" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.2 1.35"/></filter><rect width="100%" height="100%" filter="url(#m)"/></svg>')}`
function MarbleGrain() {
  return <img src={MARBLE_URL} alt="" aria-hidden="true" draggable={false} className="pointer-events-none absolute inset-0 z-[5] size-full opacity-[.22]" />
}

/* Classic Staunton-style pieces drawn for this app on a 45×45 grid, shaded like polished
 * ivory and ebony. */
const PATHS = {
  p: <path d="M22.5 9.5a4.5 4.5 0 0 0-3.7 7.1 6 6 0 0 0-2.3 4.7c0 1.9.9 3.6 2.3 4.7-3 1.4-7 5.3-7 12.5h21.4c0-7.2-4-11.1-7-12.5a6 6 0 0 0 2.3-4.7 6 6 0 0 0-2.3-4.7 4.5 4.5 0 0 0-3.7-7.1z" />,
  r: (
    <>
      <path d="M10.5 39h24v-3.5h-24z" />
      <path d="M13 35.5l1.5-4h16l1.5 4z" />
      <path d="M15 31.5v-13h15v13z" />
      <path d="M13 18.5l1.6-3h15.8l1.6 3z" />
      <path d="M12 15.5V10h4.2v2.4h3.9V10h4.8v2.4h3.9V10H33v5.5z" />
    </>
  ),
  n: (
    <>
      <path d="M12.5 39h21v-3.5h-21z" />
      <path d="M14.5 35.5c.4-4.6 3.2-7.4 6-9.6 1.6-1.3 2.2-2.8 1.6-4.3l-3.4 2c-1.6 1-3 2.6-4.6 2.3-1.8-.3-3.1-1.9-2.6-3.6.5-1.5 2.5-2.7 4.3-4.5 2-2 3-4.4 3.4-6.8l1.6 2 1.2-3.2c7.2.8 12.6 6.8 12.6 15.4v10.3z" />
    </>
  ),
  b: (
    <>
      <path d="M11 39h23v-3.5H11z" />
      <path d="M15 35.5c1.3-2.1 3.6-3.6 3.6-6.8h7.8c0 3.2 2.3 4.7 3.6 6.8z" />
      <path d="M22.5 10.5c-5.3 3.5-8 8.4-7 13 .5 2.6 2.6 4.4 4.3 5.2h5.4c1.7-.8 3.8-2.6 4.3-5.2 1-4.6-1.7-9.5-7-13z" />
      <circle cx="22.5" cy="8.3" r="2.4" />
      <path d="M25.6 15.6l-4.4 5.6" fill="none" />
    </>
  ),
  q: (
    <>
      <path d="M10.5 39h24v-3.5h-24z" />
      <path d="M13 35.5c.6-2.4 1.7-4.2 1.7-6h15.6c0 1.8 1.1 3.6 1.7 6z" />
      <path d="M14.7 29.5L9.5 15l7 8.6L18.8 12l3.7 11 3.7-11 2.3 11.6 7-8.6-5.2 14.5z" />
      <circle cx="9.5" cy="13.3" r="2" />
      <circle cx="18.8" cy="10.3" r="2" />
      <circle cx="26.2" cy="10.3" r="2" />
      <circle cx="35.5" cy="13.3" r="2" />
    </>
  ),
  k: (
    <>
      <path d="M10.5 39h24v-3.5h-24z" />
      <path d="M13 35.5c.6-2.4 1.7-4.2 1.7-6h15.6c0 1.8 1.1 3.6 1.7 6z" />
      <path d="M14.7 29.5c-3.8-2.6-6.2-6.7-4.7-10.4 1.6-3.8 6.6-4.6 9.4-1.7 1.4 1.4 2.3 3.3 3.1 5.3.8-2 1.7-3.9 3.1-5.3 2.8-2.9 7.8-2.1 9.4 1.7 1.5 3.7-.9 7.8-4.7 10.4z" />
      <path d="M22.5 22.6v-8.8" fill="none" />
      <path d="M22.5 6.5v6M19.5 9.5h6" fill="none" strokeWidth="1.9" />
    </>
  ),
}

const SHINE = {
  p: 'M20.2 13.2c.4-1.2 1.2-1.9 2.2-2.1',
  r: 'M16.6 20v10',
  n: 'M19 10.6c1-1.2 1.7-2.6 2.2-4',
  b: 'M17.4 22c.2-2.8 1.9-5.6 4.4-8',
  q: 'M16.4 28.2l-3.6-9.8',
  k: 'M15.6 26.8c-2.4-2.2-3.6-4.8-2.8-7.2',
}

const TONES = {
  w: { top: '#ffffff', mid: '#f1eee6', bottom: '#c9c3b5', stroke: '#5d5a52', shine: 0.9, eye: '#3a3a3a' },
  b: { top: '#5a5f6d', mid: '#22252e', bottom: '#07080b', stroke: '#000000', shine: 0.35, eye: '#c9ccd6' },
  // Slate silhouettes behind the header.
  ghost: { top: '#56628a', mid: '#333d60', bottom: '#1b2139', stroke: '#2a3352', shine: 0.15, eye: '#1b2139' },
  // The lavender knight of the chess logo.
  logo: { top: '#ffffff', mid: '#dfe2ff', bottom: '#9aa3e6', stroke: '#6c74b8', shine: 0.9, eye: '#4a5199' },
}

/** Classic Staunton set (cut from the reference photo): public/chess/pieces/{w|b}{type}.webp */
/* Thin outline + shadow per side, so cream pieces read on light squares and black ones on
 * dark squares. */
const PIECE_FILTER = {
  w: 'brightness(1.08) saturate(.85) drop-shadow(0 0 .6px #3b2414) drop-shadow(0 0 .6px #3b2414) drop-shadow(0 2px 2px rgb(0 0 0 / .45))',
  b: 'contrast(1.15) drop-shadow(0 0 .6px #f3e6cc) drop-shadow(0 0 .6px rgb(243 230 204 / .8)) drop-shadow(0 2px 2px rgb(0 0 0 / .5))',
}
const PIECE_IMG = (type, color) => `${import.meta.env.BASE_URL}chess/pieces/${color}${type}.webp`

export function PieceSvg({ type, color, className, style }) {
  if (color === 'w' || color === 'b')
    return <img src={PIECE_IMG(type, color)} alt="" draggable={false} className={cn('object-contain', className)} style={{ ...style, userSelect: 'none', WebkitUserDrag: 'none', filter: style?.filter ?? PIECE_FILTER[color] }} />
  const t = TONES[color]
  const id = `pc-${color}`
  return (
    <svg viewBox="0 0 45 45" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0.15" y1="0" x2="0.55" y2="1">
          <stop offset="0" stopColor={t.top} />
          <stop offset="0.45" stopColor={t.mid} />
          <stop offset="1" stopColor={t.bottom} />
        </linearGradient>
      </defs>
      <ellipse cx="22.5" cy="40.2" rx="12" ry="1.6" fill="#000" opacity=".35" />
      <g
        fill={`url(#${id})`}
        stroke={t.stroke}
        strokeWidth="1.15"
        strokeLinejoin="round"
        strokeLinecap="round"
        style={{ filter: 'drop-shadow(0 2px 1.5px rgb(0 0 0 / .35))' }}
      >
        {PATHS[type]}
      </g>
      {type === 'n' && <circle cx="19.6" cy="15.2" r="1.1" fill={t.eye} />}
      <path d={SHINE[type]} fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity={t.shine} />
    </svg>
  )
}

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

/* Battle effects. Kept here so the board carries its own animations. */
const FX_CSS = `
@keyframes cs-slide { from { transform: translate(var(--dx), var(--dy)) } to { transform: none } }
@keyframes cs-lunge { 0% { transform: translate(var(--dx), var(--dy)) } 62% { transform: translate(calc(var(--dx) * -0.12), calc(var(--dy) * -0.12)) scale(1.28) } 78% { transform: scale(.92) } 100% { transform: none } }
@keyframes cs-die { 0% { opacity: 1; transform: none; filter: none } 28% { opacity: 1; transform: translate(4%, -3%) rotate(-10deg); filter: brightness(2.4) saturate(0) } 100% { opacity: 0; transform: translate(18%, -60%) rotate(38deg) scale(.35); filter: brightness(1.5) } }
@keyframes cs-slash { 0% { stroke-dashoffset: 60; opacity: 1 } 60% { stroke-dashoffset: 0; opacity: 1 } 100% { stroke-dashoffset: 0; opacity: 0 } }
@keyframes cs-spark { 0% { transform: translate(-50%, -50%) scale(1); opacity: 1 } 100% { transform: translate(calc(-50% + var(--sx)), calc(-50% + var(--sy))) scale(0); opacity: 0 } }
@keyframes cs-float { 0% { transform: translate(-50%, 0) scale(.6); opacity: 0 } 20% { transform: translate(-50%, -40%) scale(1.15); opacity: 1 } 100% { transform: translate(-50%, -150%) scale(1); opacity: 0 } }
@keyframes cs-flash { 0% { opacity: .85 } 100% { opacity: 0 } }
@keyframes cs-shake { 0%,100% { transform: none } 20% { transform: translate(-1.2%, .6%) } 40% { transform: translate(1.2%, -.6%) } 60% { transform: translate(-.8%, .4%) } 80% { transform: translate(.6%, 0) } }
/* phones: effects keep their motion but lose blur, glow and blend layers (the costly part) */
.cs-lite *:not(img) { filter: none !important; box-shadow: none !important; mix-blend-mode: normal !important; backdrop-filter: none !important }
.cs-lite span[style*="text-shadow"], .cs-lite span { text-shadow: 0 2px 0 rgb(0 0 0 / .6) !important }
.cs-lite { will-change: transform }
.cs-lite .mix-blend-overlay, .cs-lite [style*="conic-gradient"] { display: none !important }
@keyframes cs-bob { from { transform: translateY(0) } to { transform: translateY(-3.5%) } }
/* idle bobbing only where it is cheap: real mice / desktops, and never with reduced motion */
@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .cs-bobbing { animation: cs-bob var(--bob-d) ease-in-out var(--bob-delay) infinite alternate; will-change: transform }
}
@keyframes cs-banner { 0% { transform: translate(-50%, -50%) scale(.3) rotate(-8deg); opacity: 0 } 25% { transform: translate(-50%, -50%) scale(1.18) rotate(2deg); opacity: 1 } 40% { transform: translate(-50%, -50%) scale(1) rotate(0) } 80% { opacity: 1 } 100% { transform: translate(-50%, -50%) scale(1.05); opacity: 0 } }
@keyframes cs-pawn { 0% { transform: translate(var(--dx), var(--dy)) } 8% { transform: translate(var(--dx), var(--dy)) rotate(-12deg) scale(1.08) } 16% { transform: translate(var(--dx), var(--dy)) rotate(6deg) } 24%, 66% { transform: translate(var(--dx), var(--dy)) } 100% { transform: none } }
@keyframes cs-spear { 0% { transform: translate(0, 0) scale(.7); opacity: 0 } 12% { opacity: 1 } 100% { transform: translate(var(--tx), var(--ty)) scale(1); opacity: 1 } }
@keyframes cs-shard { 0% { transform: none; opacity: 1 } 100% { transform: translate(var(--sx), var(--sy)) rotate(var(--rot)) scale(.6); opacity: 0 } }
@keyframes cs-hide { to { opacity: 0 } }
@keyframes cs-zap { 0% { opacity: 0 } 6% { opacity: 1 } 14% { opacity: .2 } 22% { opacity: 1 } 34% { opacity: .35 } 46% { opacity: 1 } 60% { opacity: .5 } 72% { opacity: 1 } 100% { opacity: 0 } }
@keyframes cs-zap-alt { 0%, 12% { opacity: 0 } 16% { opacity: 1 } 26% { opacity: 0 } 40% { opacity: 1 } 52% { opacity: 0 } 66% { opacity: .9 } 80%, 100% { opacity: 0 } }
@keyframes cs-burn { 0% { filter: none; transform: none; opacity: 1 } 8% { filter: brightness(3.2) saturate(0) } 16% { filter: brightness(.4) } 24% { filter: brightness(3) sepia(1) hue-rotate(170deg) saturate(4); transform: translate(-3%, 1%) } 32% { filter: brightness(.3); transform: translate(3%, -1%) } 40% { filter: brightness(2.6) sepia(1) hue-rotate(170deg) saturate(4); transform: translate(-2%, 0) } 55% { filter: brightness(.18) saturate(0); transform: none } 78% { filter: brightness(.12) saturate(0); opacity: 1; transform: none } 100% { filter: brightness(.1) saturate(0) blur(3px); opacity: 0; transform: translateY(-12%) scale(.9) } }
@keyframes cs-fall { 0% { transform: none; opacity: 1 } 12% { transform: translateX(-5%) } 24% { transform: translateX(4%) } 36% { transform: translateX(-4%) } 50% { transform: rotate(-6deg) } 100% { transform: rotate(84deg) translateY(10%); opacity: 0 } }
@keyframes cs-curve { 0% { transform: translate(0, 0) scale(.6); opacity: 0 } 10% { opacity: 1 } 50% { transform: translate(calc(var(--tx) * .5 + var(--px)), calc(var(--ty) * .5 + var(--py))) scale(1.1) } 100% { transform: translate(var(--tx), var(--ty)) scale(.9); opacity: 1 } }
@keyframes cs-ghost { 0% { transform: translate(var(--dx), var(--dy)); opacity: .55 } 45% { transform: translate(calc(var(--dx) * .45), calc(var(--dy) * .45 - 75%)) scale(1.45) rotate(-10deg); opacity: .45 } 86% { transform: translate(0, -8%) scale(1.15); opacity: .25 } 100% { transform: none; opacity: 0 } }
@keyframes cs-launch { 0% { transform: none; opacity: 1; filter: none } 15% { transform: translate(calc(var(--kx) * .1), -30%) rotate(40deg); filter: brightness(1.8) } 100% { transform: translate(var(--kx), -420%) rotate(var(--kr)) scale(.35); opacity: 0; filter: brightness(1) } }
@keyframes cs-crack { 0% { opacity: 0; transform: scale(.4) } 12% { opacity: 1; transform: scale(1.05) } 20% { transform: none } 75% { opacity: 1 } 100% { opacity: 0 } }
@keyframes cs-drop { 0% { transform: translate(-50%, -620%); opacity: 0 } 12% { opacity: 1 } 100% { transform: translate(-50%, 0); opacity: 1 } }
@keyframes cs-stuck { 0%, 70% { opacity: 1; transform: translate(-50%, 0) } 100% { opacity: 0; transform: translate(-50%, -8%) } }
@keyframes cs-goldify { 0% { filter: none; transform: none } 100% { filter: sepia(1) saturate(6) brightness(1.5) hue-rotate(-5deg); transform: scale(1.08) }}
@keyframes cs-shadowify { 0% { filter: none; transform: none } 100% { filter: brightness(.25) sepia(1) saturate(8) hue-rotate(-50deg); transform: scale(.92) } }
@keyframes cs-vignette { 0% { opacity: 0 } 18% { opacity: 1 } 78% { opacity: 1 } 100% { opacity: 0 } }
@keyframes cs-charge { 0% { transform: scale(.3); opacity: 0 } 35% { opacity: 1 } 100% { transform: scale(1.9); opacity: 0 } }
@keyframes cs-converge { 0% { transform: translate(calc(-50% + var(--sx)), calc(-50% + var(--sy))) scale(1); opacity: 0 } 25% { opacity: 1 } 100% { transform: translate(-50%, -50%) scale(.2); opacity: 0 } }
@keyframes cs-rays { 0% { transform: rotate(0) scale(.3); opacity: 0 } 18% { opacity: .95 } 100% { transform: rotate(70deg) scale(1.7); opacity: 0 } }
@keyframes cs-punch { 0%, 100% { transform: none } 12% { transform: scale(1.045) rotate(-.5deg) } 26% { transform: scale(.99) rotate(.4deg) } 40% { transform: translate(-.7%, .35%) } 55% { transform: translate(.5%, -.25%) } 70% { transform: translate(-.25%, 0) } }
@keyframes cs-title { 0% { transform: translate(-50%, -50%) scale(2.4); opacity: 0; filter: blur(4px) } 14% { transform: translate(-50%, -50%) scale(.95); opacity: 1; filter: none } 22% { transform: translate(-50%, -50%) scale(1.05) } 30% { transform: translate(-50%, -50%) scale(1) } 80% { opacity: 1 } 100% { transform: translate(-50%, -85%) scale(1); opacity: 0 } }
@keyframes cs-whiteflash { 0% { opacity: .6 } 100% { opacity: 0 } }
@keyframes cs-dustring { 0% { transform: scale(.3, .3); opacity: .7 } 100% { transform: scale(1.5, 1.5); opacity: 0 } }
@keyframes cs-spin { to { transform: rotate(1turn) } }
@keyframes cs-leap { 0% { transform: translate(var(--dx), var(--dy)) } 45% { transform: translate(calc(var(--dx) * .45), calc(var(--dy) * .45 - 75%)) scale(1.45) rotate(-10deg) } 86% { transform: translate(0, -8%) scale(1.15) } 93% { transform: scale(1.15, .82) } 100% { transform: none } }
@keyframes cs-dash { 0% { transform: translate(var(--dx), var(--dy)); filter: blur(0) } 50% { filter: blur(1.5px) brightness(1.4) } 100% { transform: none; filter: none } }
@keyframes cs-arc { 0% { transform: translate(0, 0) rotate(0) scale(.7); opacity: 0 } 8% { opacity: 1 } 50% { transform: translate(calc(var(--tx) * .5), calc(var(--ty) * .5 - 90%)) rotate(220deg) scale(1.25) } 100% { transform: translate(var(--tx), var(--ty)) rotate(430deg) scale(1); opacity: 1 } }
@keyframes cs-dust { 0% { opacity: 1; transform: none; filter: none } 35% { opacity: 1; filter: brightness(2.2) saturate(0) } 100% { opacity: 0; transform: translateY(-28%) scale(1.3); filter: brightness(2.4) saturate(0) blur(5px) } }
@keyframes cs-rise { 0% { transform: translate(-50%, 0) scale(1); opacity: 1 } 100% { transform: translate(calc(-50% + var(--sx)), -180%) scale(0); opacity: 0 } }
@keyframes cs-squash { 0% { transform: none; opacity: 1 } 25% { transform: translateY(32%) scale(1.35, .22); opacity: 1 } 100% { transform: translateY(36%) scale(1.5, .12); opacity: 0 } }
@keyframes cs-ring { 0% { transform: scale(.2); opacity: .95 } 100% { transform: scale(1.9); opacity: 0 } }
@keyframes cs-half-l { 0% { transform: none; opacity: 1 } 100% { transform: translate(-48%, 26%) rotate(-28deg); opacity: 0 } }
@keyframes cs-half-r { 0% { transform: none; opacity: 1 } 100% { transform: translate(48%, -18%) rotate(24deg); opacity: 0 } }
@keyframes cs-beam { 0% { opacity: 0; transform: translateX(-50%) scaleX(.15) } 20% { opacity: 1; transform: translateX(-50%) scaleX(1) } 70% { opacity: 1 } 100% { opacity: 0; transform: translateX(-50%) scaleX(1.5) } }
@keyframes cs-ascend { 0% { opacity: 1; transform: none; filter: none } 35% { opacity: 1; transform: translateY(-4%); filter: sepia(1) saturate(5) brightness(1.5) } 100% { opacity: 0; transform: translateY(-70%) scale(.85); filter: sepia(1) saturate(5) brightness(1.8) } }
/* legend set: idle breathing (transform only, cheap), and the duel on a capture */
@keyframes cs-br { from { transform: none } to { transform: translateY(-1.5%) scale(1.015, 1.035) rotate(.6deg) } }
@media (prefers-reduced-motion: no-preference) { .cs-breathe { transform-origin: 50% 92%; animation: cs-br var(--br-d) ease-in-out var(--br-delay) infinite alternate } }
.cs-lite .cs-breathe { animation-duration: calc(var(--br-d) * 1.5) }
@keyframes cs-swing { 0% { transform: none } 35% { transform: translateX(calc(var(--dir) * -6%)) rotate(calc(var(--dir) * -16deg)) scale(1.08) } 60% { transform: translateX(calc(var(--dir) * 10%)) rotate(calc(var(--dir) * 22deg)) scale(1.14) } 80% { transform: rotate(calc(var(--dir) * -4deg)) } 100% { transform: none } }
@keyframes cs-parry { 0% { transform: none; opacity: 1; filter: none } 15% { transform: rotate(calc(var(--dir) * 12deg)) translateX(calc(var(--dir) * -6%)) } 30% { transform: rotate(calc(var(--dir) * -8deg)) } 48% { transform: none; filter: none } 54% { transform: translateX(calc(var(--dir) * 14%)) rotate(calc(var(--dir) * 18deg)); filter: brightness(2.6) saturate(0) } 100% { transform: translateX(calc(var(--dir) * 42%)) translateY(12%) rotate(calc(var(--dir) * 75deg)) scale(.7); opacity: 0; filter: brightness(.6) } }
@media (prefers-reduced-motion: reduce) { .cs-anim, .cs-anim * { animation: none !important } }
`

/** Legend set (Adolat vs Yovuzlar figures): public/chess/legend/{w|b}{type}.webp */
const LEGEND_IMG = (type, color) => `${import.meta.env.BASE_URL}chess/legend/${color}${type}.webp`

function Piece({ type, color, theme, className, style }) {
  if (theme === 'legend')
    return <img src={LEGEND_IMG(type, color)} alt="" draggable={false} className={cn('object-contain', className)} style={{ ...style, userSelect: 'none', WebkitUserDrag: 'none', filter: style?.filter ?? `drop-shadow(0 2px 2px rgb(0 0 0 / .45)) drop-shadow(0 0 3px ${color === 'b' ? 'rgb(255 40 40 / .45)' : 'rgb(255 214 120 / .45)'})` }} />
  return theme === 'hero' ? <HeroPieceImg type={type} color={color} className={className} style={style} /> : <PieceSvg type={type} color={color} className={className} style={style} />
}

function squareAt(el, x, y, flipped) {
  const r = el.getBoundingClientRect()
  const f = Math.floor(((x - r.left) / r.width) * 8)
  const k = Math.floor(((y - r.top) / r.height) * 8)
  if (f < 0 || f > 7 || k < 0 || k > 7) return null
  return flipped ? `${FILES[7 - f]}${k + 1}` : `${FILES[f]}${8 - k}`
}

/** The 8×8 squares only (coordinates are drawn outside by the frame). Tap or drag to move. */
export function Board2D({ board, flipped, selected, targets, lastMove, checkSquare, hint, marks = [], onSquare }) {
  const theme = usePieceTheme((st) => st.theme)
  const sound = usePieceTheme((st) => st.sound)
  const ref = useRef(null)
  const [drag, setDrag] = useState(null)
  const [hover, setHover] = useState(null)
  // The last move made by dragging: the piece is already where it was dropped, so it must not
  // slide in again from its start square.
  const [dropped, setDropped] = useState(null)
  // The dragged piece follows the pointer through its style, not state, so the 64 squares
  // are not re-rendered on every pointer move.
  const ghostRef = useRef(null)
  const dragPos = useRef({ x: 0, y: 0 })

  const files = flipped ? [...FILES].reverse() : [...FILES]
  const ranks = flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1]
  const pieceAt = {}
  board.forEach((row) => row.forEach((p) => p && (pieceAt[p.square] = p)))

  // Remember the position before the last move, to tell a capture (and who died) from a move.
  const sig = Object.values(pieceAt)
    .map((p) => p.square + p.color + p.type)
    .join()
  const [hist, setHist] = useState({ sig, now: pieceAt, before: null })
  if (hist.sig !== sig) setHist({ sig, now: pieceAt, before: hist.now })
  const moveKey = lastMove ? `${lastMove.from}${lastMove.to}${sig.length}` : null
  const mover = lastMove && pieceAt[lastMove.to]
  let victim = null
  if (lastMove && hist.before && mover) {
    const there = hist.before[lastMove.to]
    if (there && there.color !== mover.color) victim = { ...there, square: lastMove.to }
    else if (mover.type === 'p' && lastMove.from[0] !== lastMove.to[0] && !there) {
      // En passant: the pawn that died stood beside the mover's start square.
      const sq = `${lastMove.to[0]}${lastMove.from[1]}`
      const ep = hist.before[sq]
      if (ep && !pieceAt[sq]) victim = { ...ep, square: sq }
    }
  }
  const col = (sq) => (flipped ? 7 - FILES.indexOf(sq[0]) : FILES.indexOf(sq[0]))
  const row = (sq) => (flipped ? Number(sq[1]) - 1 : 8 - Number(sq[1]))
  const animated = lastMove && hist.before && mover && hist.before[lastMove.from]?.type

  // Play every move/battle animation slower than written, so each step can be followed.
  useEffect(() => {
    const el = ref.current
    if (!el || !moveKey) return
    const id = requestAnimationFrame(() => {
      for (const a of el.getAnimations({ subtree: true })) {
        const name = String(a.animationName ?? '')
        if (name.startsWith('cs-') && !/cs-bob|cs-spin/.test(name)) a.playbackRate = 1 / FX_SLOW
      }
    })
    return () => cancelAnimationFrame(id)
  }, [moveKey])

  // Sound for the move just made, timed to its animation.
  // Once per move: effects run twice in dev (StrictMode) and on re-renders with the same move.
  const playedKey = useRef(null)
  useEffect(() => {
    if (!sound || !moveKey || !animated || playedKey.current === moveKey) return
    playedKey.current = moveKey
    playMoveSound({ type: mover.type, capture: !!victim, hero: theme !== 'classic', check: !!checkSquare })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moveKey])
  // Each warrior captures its own way (see ATTACKS); the classic set just lunges.
  // Captures stay simple and quick: the mover slides, the taken piece fades.
  const attack = null
  const shakeKey = victim ? moveKey : null
  const shakeAnim = null
  const duel = theme === 'legend' && victim && animated
  const duelDir = duel ? Math.sign(col(victim.square) - col(lastMove.from)) || 1 : 1
  // Shake the board on a capture without remounting its 64 squares (remounting caused jank).
  useEffect(() => {
    const el = ref.current
    if (!el || !shakeAnim) return
    el.style.animation = 'none'
    void el.offsetWidth
    el.style.animation = shakeAnim
  }, [shakeKey, shakeAnim])

  const onPointerDown = (e) => {
    const sq = squareAt(ref.current, e.clientX, e.clientY, flipped)
    if (!sq) return
    const piece = pieceAt[sq]
    if (!piece || targets.includes(sq)) {
      setDropped(null)
      onSquare(sq)
      return
    }
    if (sq !== selected) onSquare(sq)
    ref.current.setPointerCapture(e.pointerId)
    const r = ref.current.getBoundingClientRect()
    dragPos.current = { x: e.clientX - r.left, y: e.clientY - r.top }
    setDrag({ from: sq, piece, x: dragPos.current.x, y: dragPos.current.y, size: r.width / 8, moved: false })
  }

  const onPointerMove = (e) => {
    if (!drag) return
    const r = ref.current.getBoundingClientRect()
    dragPos.current = { x: e.clientX - r.left, y: e.clientY - r.top }
    if (ghostRef.current) ghostRef.current.style.transform = `translate(${dragPos.current.x - drag.size * 0.575}px, ${dragPos.current.y - drag.size * 0.6}px)`
    const over = squareAt(ref.current, e.clientX, e.clientY, flipped)
    // Re-render only when the drag starts or crosses into another square.
    if (!drag.moved || over !== hover) {
      setDrag((d) => (d ? { ...d, ...dragPos.current, moved: true } : d))
      setHover(over)
    }
  }

  const end = (e) => {
    if (drag && e) {
      const sq = squareAt(ref.current, e.clientX, e.clientY, flipped)
      if (drag.moved && sq && sq !== drag.from) {
        setDropped(`${drag.from}${sq}`)
        onSquare(sq)
      }
    }
    setDrag(null)
    setHover(null)
  }

  return (
    <div
      ref={ref}
      onPointerDownCapture={primeAudio}
      className={cn('cs-anim relative grid aspect-square w-full touch-none grid-cols-8 grid-rows-8 overflow-hidden rounded-[4px] shadow-[0_0_0_1.5px_#c9a14a,0_0_0_4px_#2a180e,0_0_0_5px_rgb(201_161_74/.35),inset_0_0_18px_rgb(0_0_0/.35)] select-none', LITE && 'cs-lite')}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={() => end(null)}
    >
      {ranks.map((rank, ri) =>
        files.map((file, fi) => {
          const sq = `${file}${rank}`
          const piece = pieceAt[sq]
          const dark = (ri + fi) % 2 === 1
          const isTarget = targets.includes(sq)
          const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq)
          const isHint = hint && (hint.from === sq || hint.to === sq)
          const dragging = drag?.moved && drag.from === sq
          return (
            <div
              key={sq}
              className="relative"
              style={{
                backgroundImage: dark ? SQUARE_DARK : SQUARE_LIGHT,
                boxShadow: dark ? 'inset 0 1px 0 rgb(255 255 255 / .04)' : 'inset 0 1px 0 rgb(255 255 255 / .45), inset 0 -1px 0 rgb(0 0 0 / .06)',
              }}
            >
              {isLast && <div className="absolute inset-0 bg-[#f5b82e]/35" />}
              {selected === sq && <div className="absolute inset-0 bg-[#f5b82e]/55" />}
              {isHint && <div className="absolute inset-[6%] animate-pulse rounded-[4px] shadow-[0_0_0_3px_#34c759,inset_0_0_12px_rgb(52_199_89/.6)]" />}
              {sq === checkSquare && (
                <div className="absolute inset-0 bg-[radial-gradient(circle,#ff453a_0%,rgb(255_69_58/.6)_35%,transparent_72%)]" />
              )}
              {hover === sq && drag?.moved && <div className="absolute inset-0 shadow-[inset_0_0_0_3px_rgb(255_255_255/.8)]" />}
              {piece && (() => {
                const moved = animated && sq === lastMove.to && dropped !== `${lastMove.from}${lastMove.to}`
                const dx = moved ? `${((col(lastMove.from) - col(sq)) * 100) / 0.96}%` : 0
                const dy = moved ? `${((row(lastMove.from) - row(sq)) * 100) / 0.96}%` : 0
                return (
                  <div
                    key={moved ? moveKey : 'still'}
                    className={cn('absolute inset-[2%] z-10 size-[96%] cursor-grab', dragging && 'opacity-25')}
                    style={moved ? { '--dx': dx, '--dy': dy, animation: `cs-slide ${duel ? 320 : 200}ms cubic-bezier(.2,.8,.3,1)`, willChange: 'transform' } : undefined}
                  >
                    <Piece
                      type={piece.type}
                      color={piece.color}
                      theme={theme}
                      className={cn('size-full', theme === 'legend' && !moved && 'cs-breathe')}
                      style={
                        theme === 'legend'
                          ? moved && duel
                            ? { '--dir': duelDir, transformOrigin: '50% 92%', animation: 'cs-swing 420ms cubic-bezier(.3,.1,.3,1) 300ms both' }
                            : !moved
                              ? { '--br-d': `${2.6 + ((fi * 5 + ri * 3) % 4) * 0.3}s`, '--br-delay': `${-(fi * 3 + ri) * 0.37}s` }
                              : undefined
                          : undefined
                      }
                    />
                  </div>
                )
              })()}
              {marks.includes(sq) && (
                <svg viewBox="0 0 24 24" className="pointer-events-none absolute inset-[22%] animate-pulse drop-shadow-[0_2px_4px_rgb(245_184_46/.7)]" aria-hidden="true">
                  <path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5-4.9-4.5 6.6-.8z" fill="#f5b82e" stroke="#c98a0c" strokeWidth="1.2" strokeLinejoin="round" />
                </svg>
              )}
              {isTarget &&
                (piece ? (
                  <div className="pointer-events-none absolute inset-[4%] z-20 rounded-full border-[3px] border-[#ff453a] shadow-[0_0_0_1.5px_#fff,0_0_12px_rgb(255_69_58/.9),inset_0_0_10px_rgb(255_69_58/.55)]" />
                ) : (
                  <div className="pointer-events-none absolute top-1/2 left-1/2 z-20 size-[32%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#34c759] shadow-[0_0_0_1.5px_rgb(0_0_0/.35),0_0_12px_rgb(52_199_89/.95)]" />
                ))}
            </div>
          )
        }),
      )}
      {attack && (
        <Cinematic
          key={`cine-${moveKey}`}
          attack={attack}
          color={mover.color}
          from={{ x: col(lastMove.from) * 12.5 + 6.25, y: row(lastMove.from) * 12.5 + 6.25 }}
          at={{ x: col(victim.square) * 12.5 + 6.25, y: row(victim.square) * 12.5 + 6.25 }}
        />
      )}
      {attack?.proj && (
        <Projectile
          key={`proj-${moveKey}`}
          kind={attack.proj}
          color={mover.color}
          left={col(lastMove.from) * 12.5}
          top={row(lastMove.from) * 12.5}
          dc={col(victim.square) - col(lastMove.from)}
          dr={row(victim.square) - row(lastMove.from)}
          T={attack.T}
        />
      )}
      {attack?.fx === 'kick' &&
        !LITE &&
        [70, 140, 210].map((d, i) => (
          <div
            key={`ghost-${moveKey}-${i}`}
            className="pointer-events-none absolute z-[9] size-[12.5%]"
            style={{ left: `${col(lastMove.to) * 12.5}%`, top: `${row(lastMove.to) * 12.5}%`, '--dx': `${((col(lastMove.from) - col(lastMove.to)) * 100)}%`, '--dy': `${((row(lastMove.from) - row(lastMove.to)) * 100)}%`, opacity: 0, animation: `cs-ghost 620ms cubic-bezier(.3,.6,.4,1) ${d}ms both` }}
          >
            <Piece type="n" color={mover.color} theme={theme} className="size-full" style={{ filter: `sepia(1) saturate(6) hue-rotate(${mover.color === 'b' ? -60 : 10}deg) brightness(${1.6 - i * 0.2}) blur(${i * 0.6}px)` }} />
          </div>
        ))}
      {duel && (
        <div key={`duel-${moveKey}`} className="pointer-events-none absolute z-[12] size-[12.5%]" style={{ left: `${col(victim.square) * 12.5}%`, top: `${row(victim.square) * 12.5}%` }}>
          <svg viewBox="0 0 40 40" className="absolute inset-[-20%] overflow-visible" style={{ transform: duelDir < 0 ? 'scaleX(-1)' : undefined }}>
            <path d="M6 6 Q22 14 34 34" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="60" style={{ animation: 'cs-slash 300ms ease-out 470ms both', filter: `drop-shadow(0 0 4px ${mover.color === 'b' ? '#ff2a3a' : '#ffd257'})` }} />
            <path d="M12 3 Q26 12 37 28" fill="none" stroke={mover.color === 'b' ? '#ff8a8a' : '#ffe7a3'} strokeWidth="1.8" strokeLinecap="round" strokeDasharray="60" style={{ animation: 'cs-slash 280ms ease-out 540ms both' }} />
          </svg>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className="absolute top-1/2 left-1/2 size-[9%] rounded-full" style={{ background: mover.color === 'b' ? '#ff4a3a' : '#ffd257', '--sx': `${Math.cos(i * 1.05) * 70}%`, '--sy': `${Math.sin(i * 1.05) * 70}%`, opacity: 0, animation: 'cs-spark 420ms ease-out 500ms both' }} />
          ))}
        </div>
      )}
      {victim &&
        (duel ? (
          <div key={moveKey} className="pointer-events-none absolute z-[5] size-[12.5%] p-[2%]" style={{ left: `${col(victim.square) * 12.5}%`, top: `${row(victim.square) * 12.5}%`, '--dir': duelDir, transformOrigin: '50% 92%', animation: 'cs-parry 940ms ease-out forwards' }}>
            <Piece type={victim.type} color={victim.color} theme={theme} className="size-full" />
          </div>
        ) : attack ? (
          <VictimFx key={moveKey} dir={Math.sign(col(victim.square) - col(lastMove.from)) || 1} kind={attack.fx} T={attack.T} victim={victim} color={mover.color} theme={theme} left={col(victim.square) * 12.5} top={row(victim.square) * 12.5} />
        ) : (
          <div key={moveKey} className="pointer-events-none absolute z-[5] size-[12.5%] p-[2%]" style={{ left: `${col(victim.square) * 12.5}%`, top: `${row(victim.square) * 12.5}%`, animation: 'cs-hide 200ms ease-out forwards' }}>
            <Piece type={victim.type} color={victim.color} theme={theme} className="size-full" />
          </div>
        ))}
      {checkSquare && <CheckBanner key={`check-${moveKey}`} />}
      <MarbleGrain />
      <style>{FX_CSS}</style>
      {drag?.moved && (
        <div
          ref={ghostRef}
          className="pointer-events-none absolute top-0 left-0 z-20 will-change-transform"
          style={{ width: drag.size * 1.15, height: drag.size * 1.15, transform: `translate(${drag.x - drag.size * 0.575}px, ${drag.y - drag.size * 0.6}px)` }}
        >
          <Piece type={drag.piece.type} color={drag.piece.color} theme={theme} className="size-full" />
        </div>
      )}
    </div>
  )
}

/** Fills the space left between the cards with the biggest square board that fits, so the
 * whole game stays on one screen. `overlay` sits over the board (the result card). */
export function BoardArea({ flipped, overlay, top, bottom, reserve = 140, children }) {
  // Two player cards (58px) and their gaps (10px) sit with the board in this column.
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-center gap-2.5" style={{ containerType: 'size' }}>
      {top}
      <div className="relative mx-auto" style={{ width: `min(100cqw, calc(100cqh - ${reserve}px))` }}>
        <BoardFrame flipped={flipped}>{children}</BoardFrame>
        {overlay}
      </div>
      {bottom}
    </div>
  )
}

/** The cinematic frame around a warrior's capture: the board darkens around the duel, the
 * attacker gathers power, and at impact light rays, a double shockwave, a white flash and the
 * attack's name in gold. Positions are board percentages of square centres. */
function Cinematic({ attack, color, from, at }) {
  const T = attack.T
  const glow = color === 'b' ? '#ff2a3a' : '#ffd75e'
  const chargeFor = Math.max(260, T - 80)
  const sq = (p) => ({ left: `${p.x - 6.25}%`, top: `${p.y - 6.25}%` })
  const titleX = Math.min(78, Math.max(22, at.x))
  const titleY = at.y < 22 ? at.y + 14 : at.y - 13
  return (
    <>
      {/* cinematic vignette centred on the duel */}
      <div
        className="pointer-events-none absolute inset-0 z-[11]"
        style={{ background: `radial-gradient(circle at ${(from.x + at.x) / 2}% ${(from.y + at.y) / 2}%, transparent 22%, rgb(4 5 12 / .62) 78%)`, opacity: 0, animation: `cs-vignette ${T + 1100}ms ease-in-out forwards` }}
      />
      {/* attacker gathering power */}
      <div className="pointer-events-none absolute z-[9] size-[12.5%]" style={sq(from)}>
        <div className="absolute -inset-[35%] rounded-full" style={{ background: `radial-gradient(circle, ${glow}cc, ${glow}33 45%, transparent 70%)`, opacity: 0, animation: `cs-charge ${chargeFor}ms ease-out forwards` }} />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2
          return (
            <span
              key={i}
              className="absolute top-1/2 left-1/2 size-[12%] rounded-full"
              style={{ background: '#fff', boxShadow: `0 0 6px ${glow}, 0 0 10px ${glow}`, '--sx': `${Math.cos(a) * 520}%`, '--sy': `${Math.sin(a) * 520}%`, opacity: 0, animation: `cs-converge ${chargeFor * 0.8}ms ease-in ${(i % 4) * 40}ms forwards` }}
            />
          )
        })}
      </div>
      {/* impact: spinning light rays, double shockwave */}
      <div className="pointer-events-none absolute z-[35] size-[12.5%]" style={sq(at)}>
        <div
          className="absolute -inset-[150%] rounded-full"
          style={{ background: `repeating-conic-gradient(from 0deg, rgb(255 246 200 / .85) 0deg 5deg, transparent 5deg 22deg)`, maskImage: 'radial-gradient(circle, #000 15%, transparent 62%)', WebkitMaskImage: 'radial-gradient(circle, #000 15%, transparent 62%)', opacity: 0, animation: `cs-rays 760ms ease-out ${T}ms forwards` }}
        />
        <div className="absolute -inset-[60%] rounded-full border-[3px]" style={{ borderColor: glow, boxShadow: `0 0 12px ${glow}`, opacity: 0, animation: `cs-ring 520ms ease-out ${T}ms forwards` }} />
        <div className="absolute -inset-[110%] rounded-full border-2 border-white/80" style={{ opacity: 0, animation: `cs-ring 700ms ease-out ${T + 70}ms forwards` }} />
      </div>
      {/* the whole board flashes on impact */}
      <div className="pointer-events-none absolute inset-0 z-[36] bg-white mix-blend-overlay" style={{ opacity: 0, animation: `cs-whiteflash 260ms ease-out ${T}ms forwards` }} />
      {/* the attack's name */}
      <span
        className="pointer-events-none absolute z-[45] font-black tracking-[0.03em] whitespace-nowrap italic"
        style={{
          left: `${titleX}%`,
          top: `${titleY}%`,
          fontSize: 'clamp(18px, 6.4vw, 34px)',
          color: color === 'b' ? '#ff4a4a' : '#ffe27a',
          WebkitTextStroke: color === 'b' ? '1.6px #1a0510' : '1.6px #4a2200',
          textShadow: color === 'b' ? `0 3px 0 #5a0820, 0 6px 14px rgb(0 0 0 / .7), 0 0 18px #b62cff` : `0 3px 0 #9c5a00, 0 6px 14px rgb(0 0 0 / .55), 0 0 18px ${glow}`,
          opacity: 0,
          animation: `cs-title 1250ms cubic-bezier(.2,.8,.3,1) ${Math.max(0, T - 60)}ms forwards`,
        }}
      >
        {color === 'b' ? attack.evilTitle : attack.title}
      </span>
    </>
  )
}

/** What flies from the attacker to the victim: the pawn's burning spear, the golem's boulder,
 * or the mage's magic orb. */
function Projectile({ kind, color, left, top, dc, dr, T }) {
  const angle = (Math.atan2(dr, dc) * 180) / Math.PI
  const flame = color === 'b' ? ['#ff9ad0', '#b62cff', '#3a0866'] : ['#fffbe0', '#ffd75e', '#ff9a1f']
  const magic = color === 'b' ? ['#ffc2d0', '#ff2a3a', '#4a0020'] : ['#fffdf0', '#ffe27a', '#e0a010']
  const vars = { left: `${left}%`, top: `${top}%`, '--tx': `${dc * 100}%`, '--ty': `${dr * 100}%` }
  if (kind === 'lightning') return <Lightning color={color} left={left} top={top} dc={dc} dr={dr} T={T} />
  if (kind === 'arrows' || kind === 'shuriken') {
    const len = Math.hypot(dc, dr) || 1
    const [pc, pr] = [-dr / len, dc / len]
    const n = 5
    return Array.from({ length: n }, (_, i) => {
      const k = i - (n - 1) / 2
      const arrive = T - (n - 1 - i) * 45
      const fly = kind === 'arrows' ? 340 : 480
      const end = { tx: `${(dc + pc * k * 0.16) * 100}%`, ty: `${(dr + pr * k * 0.16) * 100}%` }
      const bend = kind === 'arrows' ? 0.35 + Math.abs(k) * 0.15 : k * 0.55
      const v = { left: `${left}%`, top: `${top}%`, '--tx': end.tx, '--ty': end.ty, '--px': `${(kind === 'arrows' ? -Math.abs(pr) || -1 : pc) * bend * 100}%`, '--py': `${(kind === 'arrows' ? -1 : pr) * bend * 100}%` }
      const angle = (Math.atan2(dr, dc) * 180) / Math.PI
      return (
        <div key={i} className="pointer-events-none absolute z-30 size-[12.5%]" style={{ ...v, animation: `cs-curve ${fly}ms cubic-bezier(.4,0,.7,1) ${arrive - fly}ms both, cs-hide 1ms linear ${arrive + 10}ms forwards` }}>
          {kind === 'arrows' ? (
            <svg viewBox="0 0 40 40" className="absolute -inset-[20%] overflow-visible" style={{ transform: `rotate(${angle}deg)` }}>
              {color === 'b' ? (
                <>
                  {/* cursed black arrow: barbed head glowing red, ragged black fletching */}
                  <path d="M-2 20H30" stroke="#ff2a3a" strokeWidth="3" opacity=".35" style={{ filter: 'blur(1.2px)' }} />
                  <path d="M4 20H32" stroke="#1c1622" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M30 15l9 5-9 5 2-5z" fill="#1c1622" stroke="#ff2a3a" strokeWidth=".9" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 2px #ff2a3a)' }} />
                  <path d="M4 20l-4-5 3 1 1-2 3 6-3 6-1-2-3 1z" fill="#2a1830" stroke="#1c1420" strokeWidth=".8" strokeLinejoin="round" />
                </>
              ) : (
                <>
                  <path d="M4 20H32" stroke="#8a5a32" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M31 16.5L38 20l-7 3.5z" fill="#dfe6f2" stroke="#1c1420" strokeWidth=".9" strokeLinejoin="round" />
                  <path d="M4 20l-3-4h5l3 4-3 4h-5z" fill="#3f7be0" stroke="#1c1420" strokeWidth=".8" strokeLinejoin="round" />
                </>
              )}
              <path d="M-6 20H6" stroke="#fff" strokeWidth="1" opacity=".5" />
            </svg>
          ) : (
            color === 'b' ? (
              <svg viewBox="0 0 40 40" className="absolute inset-[14%] overflow-visible" style={{ animation: 'cs-spin 160ms linear infinite', filter: 'drop-shadow(0 0 3px #ff2a3a) drop-shadow(0 0 6px #6a0a8a)' }}>
                {/* shadow blade: hooked black star with a burning core */}
                <path d="M20 1c3 5 3 10 2 14 4-1 10-1 17 3-5 3-10 3-14 2 1 4 1 10-3 17-3-5-3-10-2-14-4 1-10 1-17-3 5-3 10-3 14-2-1-4-1-10 3-17z" fill="#1c1622" stroke="#ff2a3a" strokeWidth="1.2" strokeLinejoin="round" />
                <circle cx="20" cy="20" r="3.6" fill="#12000a" stroke="#ff2a3a" strokeWidth=".8" />
                <circle cx="20" cy="20" r="1.6" fill="#ffd23a" />
              </svg>
            ) : (
              <svg viewBox="0 0 40 40" className="absolute inset-[6%] overflow-visible" style={{ animation: 'cs-spin 900ms linear infinite', filter: 'drop-shadow(0 0 4px #ffe27a) drop-shadow(0 0 10px #fff3b0)' }}>
                {/* orb of holy light with radiant rays */}
                <circle cx="20" cy="20" r="17" fill="#ffe27a" opacity=".25" />
                <path d="M20 0l2.2 14.6L34 6l-8.6 11.8L40 20l-14.6 2.2L34 34l-11.8-8.6L20 40l-2.2-14.6L6 34l8.6-11.8L0 20l14.6-2.2L6 6l11.8 8.6z" fill="#fff3b0" opacity=".9" />
                <circle cx="20" cy="20" r="8" fill="#ffd75e" />
                <circle cx="20" cy="20" r="5" fill="#fffdf0" />
              </svg>
            )
          )}
        </div>
      )
    })
  }
  if (kind === 'boulder') {
    return (
      <div className="pointer-events-none absolute z-30 size-[12.5%]" style={{ ...vars, animation: `cs-arc 420ms cubic-bezier(.4,0,.8,.6) ${T - 420}ms both, cs-hide 1ms linear ${T + 10}ms forwards` }}>
        <svg viewBox="0 0 40 40" className="absolute inset-[4%] overflow-visible">
          <path d="M8 22c-1-7 4-13 11-14 8-1 14 4 14 11 0 8-6 13-13 13-6 0-11-4-12-10z" fill="#9aa0ad" stroke="#1c1420" strokeWidth="2" strokeLinejoin="round" />
          <path d="M14 16l5 3-2 5M24 13l1 6 6 2M18 27l5-3" stroke="#6f7584" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M13 13c2-2 4-3 6-3" stroke="#d6dae3" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    )
  }
  if (kind === 'orb') {
    return (
      <div className="pointer-events-none absolute z-30 size-[12.5%]" style={{ ...vars, animation: `cs-spear 300ms cubic-bezier(.5,0,.9,.6) ${T - 300}ms both, cs-hide 1ms linear ${T + 10}ms forwards` }}>
        <svg viewBox="0 0 40 40" className="absolute -inset-[35%] overflow-visible" style={{ transform: `rotate(${angle}deg)` }}>
          <path d="M-18 20 Q8 10 26 20 Q8 30 -18 20z" fill={magic[1]} opacity=".45" style={{ filter: 'blur(2px)' }} />
          <path d="M-2 20 Q12 15 26 20 Q12 25 -2 20z" fill={magic[0]} opacity=".85" />
          <circle cx="26" cy="20" r="6.5" fill={magic[1]} style={{ filter: `drop-shadow(0 0 5px ${magic[1]}) drop-shadow(0 0 10px ${magic[2]})` }} />
          <circle cx="26" cy="20" r="3.2" fill="#fff" />
        </svg>
      </div>
    )
  }
  return (
    <div className="pointer-events-none absolute z-30 size-[12.5%]" style={{ ...vars, animation: `cs-spear 380ms cubic-bezier(.5,0,.9,.6) ${T - 370}ms both, cs-hide 1ms linear ${T + 10}ms forwards` }}>
      <svg viewBox="0 0 40 40" className="absolute -inset-[35%] overflow-visible" style={{ transform: `rotate(${angle}deg)` }}>
        <defs>
          <linearGradient id="cs-fire" x1="0" x2="1">
            <stop offset="0" stopColor={flame[2]} stopOpacity="0" />
            <stop offset=".55" stopColor={flame[1]} />
            <stop offset="1" stopColor={flame[0]} />
          </linearGradient>
        </defs>
        <path d="M-14 20 Q4 12 26 17 L26 23 Q4 28 -14 20z" fill="url(#cs-fire)" style={{ filter: 'blur(1.2px)' }} />
        <path d="M-4 20 Q8 16 24 18.6 L24 21.4 Q8 24 -4 20z" fill={flame[0]} opacity=".9" />
        {color === 'b' ? (
          <>
            {/* cursed glaive: black haft, hooked serrated blade */}
            <path d="M6 20H29" stroke="#1c1622" strokeWidth="2" strokeLinecap="round" />
            <path d="M28 15.4l2 1.6 1-1.2 1.2 1.6 1.4-.8L39 20l-5.4 3.4-1.4-.8-1.2 1.6-1-1.2-2 1.6 1-4.6z" fill="#1c1622" stroke="#ff2a3a" strokeWidth=".9" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 3px ${flame[1]})` }} />
            <path d="M26 20l-2.4-4.4 3.6 3z" fill="#1c1622" stroke="#1c1420" strokeWidth=".6" />
          </>
        ) : (
          <>
            <path d="M6 20H30" stroke="#8a5a32" strokeWidth="2" strokeLinecap="round" />
            <path d="M29 16.6L37 20l-8 3.4z" fill="#eef2f8" stroke="#1c1420" strokeWidth="1" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 3px ${flame[1]})` }} />
          </>
        )}
      </svg>
    </div>
  )
}

function ValuePop({ type, at }) {
  if (!VALUE[type]) return null
  return (
    <span
      className="absolute top-0 left-1/2 z-10 text-[clamp(14px,4.5vw,22px)] font-black whitespace-nowrap text-[#ffd257] [-webkit-text-stroke:1.5px_#5a2a00] [text-shadow:0_2px_6px_rgb(0_0_0/.6)]"
      style={{ animation: `cs-float 1100ms ease-out ${at}ms both` }}
    >
      −{VALUE[type]}
    </span>
  )
}

/** How the victim goes, by attack: shattered, dissolved to dust, stomped flat, cut in two, or
 * turned to gold by a royal beam. */
function VictimFx({ kind, T, victim, color, theme, left, top, dir = 1 }) {
  const box = { left: `${left}%`, top: `${top}%` }
  const piece = (style) => <Piece type={victim.type} color={victim.color} theme={theme} className="size-full" style={style} />
  if (kind === 'shatter') return <ShatterFx victim={victim} theme={theme} left={left} top={top} T={T} />
  const glow = color === 'b' ? '#ff2a3a' : '#ffd75e'
  return (
    <div className="pointer-events-none absolute z-30 size-[12.5%]" style={box}>
      {kind === 'dust' && (
        <>
          <div className="absolute inset-[2%]" style={{ animation: `cs-dust 700ms ease-out ${T}ms both` }}>
            {piece()}
          </div>
          <div className="absolute -inset-[45%] rounded-full" style={{ background: `radial-gradient(circle, #fff, ${glow}aa 35%, transparent 70%)`, opacity: 0, animation: `cs-flash 450ms ease-out ${T}ms forwards` }} />
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              className="absolute bottom-[20%] size-[10%] rounded-full"
              style={{ left: `${15 + ((i * 37) % 70)}%`, background: i % 2 ? '#fff' : glow, boxShadow: `0 0 6px ${glow}`, '--sx': `${((i % 5) - 2) * 25}%`, opacity: 0, animation: `cs-rise 900ms ease-out ${T + 60 + (i % 6) * 50}ms forwards` }}
            />
          ))}
        </>
      )}
      {kind === 'burn' && (
        <>
          <div className="absolute inset-[2%]" style={{ animation: `cs-burn 1000ms linear ${T}ms both` }}>
            {piece()}
          </div>
          <div className="absolute -inset-[40%] rounded-full" style={{ background: `radial-gradient(circle, #fff, ${glow}99 35%, transparent 70%)`, opacity: 0, animation: `cs-zap 700ms linear ${T}ms forwards` }} />
          {Array.from({ length: 8 }, (_, i) => (
            <span key={`s${i}`} className="absolute top-1/2 left-1/2 h-[3%] w-[22%] rounded-full" style={{ background: '#fff', boxShadow: `0 0 6px ${glow}`, rotate: `${i * 45 + 10}deg`, '--sx': `${Math.cos(i * 0.785) * 90}%`, '--sy': `${Math.sin(i * 0.785) * 90}%`, opacity: 0, animation: `cs-spark 380ms ease-out ${T + (i % 3) * 90}ms forwards` }} />
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <span key={`m${i}`} className="absolute bottom-[30%] size-[34%] rounded-full bg-[#5b5f6b]/70 blur-[3px]" style={{ left: `${10 + i * 13}%`, '--sx': `${(i - 2.5) * 14}%`, opacity: 0, animation: `cs-rise 1100ms ease-out ${T + 450 + i * 60}ms forwards` }} />
          ))}
        </>
      )}
      {kind === 'fall' && (
        <>
          <div className="absolute inset-[2%] origin-bottom" style={{ animation: `cs-fall 900ms ease-in ${T - 180}ms both` }}>
            {piece()}
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} className="absolute -inset-[20%] rounded-full bg-[radial-gradient(circle,rgb(255_255_255/.9),rgb(255_80_60/.4)_40%,transparent_65%)]" style={{ opacity: 0, animation: `cs-flash 260ms ease-out ${T - 180 + i * 90}ms forwards` }} />
          ))}
        </>
      )}
      {kind === 'kick' && (
        <>
          <svg viewBox="0 0 40 40" className="absolute -inset-[60%] overflow-visible" style={{ opacity: 0, animation: `cs-crack 1100ms ease-out ${T}ms forwards` }}>
            <path d="M20 26 L8 30 L2 28 M20 26 L12 38 M20 26 L26 39 M20 26 L33 33 L39 36 M20 26 L35 22 M20 26 L5 21 M12 38 L9 40 M26 39 L30 40" stroke="#1c1420" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".75" />
            <ellipse cx="20" cy="27" rx="9" ry="3.6" fill="#1c1420" opacity=".35" />
          </svg>
          <div className="absolute -inset-[40%] rounded-full border-[3px] border-[#ffd257]" style={{ opacity: 0, animation: `cs-ring 520ms ease-out ${T}ms forwards` }} />
          <div className="absolute -inset-[15%] rounded-full border-2 border-white" style={{ opacity: 0, animation: `cs-ring 480ms ease-out ${T + 80}ms forwards` }} />
          <div className="absolute -inset-[45%] rounded-full bg-[radial-gradient(circle,#fff6d0,rgb(255_150_40/.6)_35%,transparent_70%)]" style={{ opacity: 0, animation: `cs-flash 400ms ease-out ${T}ms forwards` }} />
          <div className="absolute inset-[2%] z-10" style={{ '--kx': `${dir * 260}%`, '--kr': `${dir * 760}deg`, animation: `cs-launch 820ms cubic-bezier(.2,.6,.5,1) ${T}ms both` }}>
            {piece()}
          </div>
          {Array.from({ length: 10 }, (_, i) => {
            const a = Math.PI + (i / 9) * Math.PI
            return <span key={i} className="absolute top-[78%] left-1/2 size-[14%] rotate-45 rounded-[2px] bg-[#7d8396]" style={{ '--sx': `${Math.cos(a) * 140}%`, '--sy': `${Math.sin(a) * 120}%`, opacity: 0, animation: `cs-spark 700ms cubic-bezier(.2,.7,.5,1) ${T}ms forwards` }} />
          })}
        </>
      )}
      {kind === 'excalibur' && color !== 'b' && (
        <>
          <div className="absolute bottom-[10%] left-1/2 h-[900%] w-[80%] origin-bottom bg-gradient-to-t from-[#fff6c8] via-[#ffd257]/70 to-transparent" style={{ opacity: 0, filter: 'blur(1px)', animation: `cs-beam 900ms ease-out ${T - 380}ms forwards` }} />
          <div className="absolute inset-[2%]" style={{ animation: `cs-goldify 200ms ease-out ${T - 120}ms both, cs-hide 1ms linear ${T + 120}ms forwards` }}>
            {piece()}
          </div>
          <svg viewBox="0 0 20 60" className="absolute bottom-[18%] left-1/2 z-10 h-[230%] w-[78%] overflow-visible" style={{ animation: `cs-drop 380ms cubic-bezier(.6,0,1,.6) ${T - 380}ms both, cs-stuck 700ms ease-in ${T}ms forwards`, filter: 'drop-shadow(0 0 4px #ffd257)' }}>
            <path d="M10 60 L7 54 V18 H13 V54 Z" fill="#eef2f8" stroke="#1c1420" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M10 56 V20" stroke="#b7c0d1" strokeWidth="1" />
            <path d="M1 18 H19 V14 H1 Z" fill="#f2c54b" stroke="#1c1420" strokeWidth="1.2" strokeLinejoin="round" />
            <circle cx="10" cy="16" r="1.6" fill="#e0314b" stroke="#1c1420" strokeWidth=".6" />
            <path d="M8 14 V4 H12 V14 Z" fill="#7a4a2a" stroke="#1c1420" strokeWidth="1.1" />
            <circle cx="10" cy="3" r="2.6" fill="#f2c54b" stroke="#1c1420" strokeWidth="1.1" />
          </svg>
          <div className="absolute -inset-[60%] rounded-full bg-[radial-gradient(circle,#fffbe6,rgb(255_210_87/.8)_30%,transparent_70%)]" style={{ opacity: 0, animation: `cs-flash 600ms ease-out ${T}ms forwards` }} />
          <div className="absolute -inset-[40%] rounded-full border-[3px] border-[#ffd257]" style={{ opacity: 0, animation: `cs-ring 600ms ease-out ${T}ms forwards` }} />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2
            return (
              <span key={i} className="absolute top-1/2 left-1/2 flex size-[22%] items-center justify-center rounded-full border-2 border-[#9c6c16]" style={{ background: 'radial-gradient(circle at 35% 30%, #fff3b0, #f2c54b 55%, #c48f17)', boxShadow: '0 0 6px #ffd257', '--sx': `${Math.cos(a) * (260 + (i % 3) * 60)}%`, '--sy': `${Math.sin(a) * 220}%`, opacity: 0, animation: `cs-spark 900ms cubic-bezier(.2,.6,.5,1) ${T + 100 + (i % 4) * 30}ms forwards` }} />
            )
          })}
        </>
      )}
      {kind === 'excalibur' && color === 'b' && (
        <>
          <div className="absolute bottom-[10%] left-1/2 h-[900%] w-[80%] origin-bottom bg-gradient-to-t from-[#ff3a4a] via-[#6a0a8a]/70 to-transparent" style={{ opacity: 0, filter: 'blur(1px)', animation: `cs-beam 900ms ease-out ${T - 380}ms forwards` }} />
          <div className="absolute inset-[2%]" style={{ animation: `cs-shadowify 200ms ease-out ${T - 120}ms both, cs-hide 1ms linear ${T + 120}ms forwards` }}>
            {piece()}
          </div>
          <svg viewBox="0 0 20 60" className="absolute bottom-[18%] left-1/2 z-10 h-[230%] w-[78%] overflow-visible" style={{ animation: `cs-drop 380ms cubic-bezier(.6,0,1,.6) ${T - 380}ms both, cs-stuck 700ms ease-in ${T}ms forwards`, filter: 'drop-shadow(0 0 4px #ff2a3a)' }}>
            <path d="M10 60 L6.6 54 L8 50 L6.4 45 L8 40 L6.4 34 L8 28 L6.6 18 H13.4 L12 28 L13.6 34 L12 40 L13.6 45 L12 50 L13.4 54 Z" fill="#1c1622" stroke="#1c1420" strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M10 56 L11 50 L9 44 L11 38 L9 32 L11 26 L10 20" stroke="#ff2a3a" strokeWidth="1" fill="none" style={{ filter: 'drop-shadow(0 0 1.5px #ff2a3a)' }} />
            <path d="M1 18 L-2 12 L4 14 H16 L22 12 L19 18 Z" fill="#1c1622" stroke="#1c1420" strokeWidth="1.2" strokeLinejoin="round" />
            <circle cx="10" cy="16" r="1.6" fill="#e0314b" stroke="#1c1420" strokeWidth=".6" />
            <path d="M8 14 V4 H12 V14 Z" fill="#7a4a2a" stroke="#1c1420" strokeWidth="1.1" />
            <circle cx="10" cy="3" r="2.6" fill="#ff2a3a" stroke="#1c1420" strokeWidth="1.1" />
          </svg>
          <div className="absolute -inset-[60%] rounded-full bg-[radial-gradient(circle,#ffd0d8,rgb(255_42_58/.8)_30%,transparent_70%)]" style={{ opacity: 0, animation: `cs-flash 600ms ease-out ${T}ms forwards` }} />
          <div className="absolute -inset-[40%] rounded-full border-[3px] border-[#ff2a3a]" style={{ opacity: 0, animation: `cs-ring 600ms ease-out ${T}ms forwards` }} />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2
            return (
              <span key={i} className="absolute top-1/2 left-1/2 flex size-[22%] items-center justify-center rounded-full border-2 border-[#3a0808]" style={{ background: 'radial-gradient(circle at 35% 30%, #ffb0b0, #b0101e 55%, #2a0008)', boxShadow: '0 0 6px #ff2a3a', '--sx': `${Math.cos(a) * (260 + (i % 3) * 60)}%`, '--sy': `${Math.sin(a) * 220}%`, opacity: 0, animation: `cs-spark 900ms cubic-bezier(.2,.6,.5,1) ${T + 100 + (i % 4) * 30}ms forwards` }} />
            )
          })}
        </>
      )}
      {kind === 'stomp' && (
        <>
          <div className="absolute inset-[2%] origin-bottom" style={{ animation: `cs-squash 620ms ease-out ${T}ms both` }}>
            {piece()}
          </div>
          <div className="absolute -inset-[30%] rounded-full border-[3px] border-[#ffe7a3]" style={{ opacity: 0, animation: `cs-ring 520ms ease-out ${T}ms forwards` }} />
          <div className="absolute -inset-[10%] rounded-full border-2 border-white" style={{ opacity: 0, animation: `cs-ring 520ms ease-out ${T + 90}ms forwards` }} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = Math.PI + (i / 7) * Math.PI
            return <span key={i} className="absolute top-[85%] left-1/2 size-[16%] rounded-full bg-[#b9a27e]" style={{ '--sx': `${Math.cos(a) * 110}%`, '--sy': `${Math.sin(a) * 50}%`, opacity: 0, animation: `cs-spark 600ms ease-out ${T}ms forwards` }} />
          })}
        </>
      )}
      {kind === 'split' && (
        <>
          <div className="absolute inset-[2%]" style={{ animation: `cs-hide 1ms linear ${T}ms forwards` }}>
            {piece()}
          </div>
          {['l', 'r'].map((side) => (
            <div key={side} className="absolute inset-[2%]" style={{ clipPath: side === 'l' ? 'polygon(0 0, 70% 0, 30% 100%, 0 100%)' : 'polygon(70% 0, 100% 0, 100% 100%, 30% 100%)', opacity: 0, animation: `cs-half-${side} 650ms cubic-bezier(.3,.6,.4,1) ${T}ms forwards` }}>
              {piece()}
            </div>
          ))}
          <svg viewBox="0 0 40 40" className="absolute -inset-[35%] overflow-visible">
            {[
              ['M6 6 L34 34', 260],
              ['M34 8 L6 32', 160],
              ['M27 2 L13 38', 50],
            ].map(([d, before]) => (
              <path key={d} d={d} stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray="60" style={{ animation: `cs-slash 260ms ease-out ${T - before}ms both`, filter: 'drop-shadow(0 0 4px #ffd257)' }} />
            ))}
          </svg>
          <div className="absolute -inset-[30%] rounded-full bg-[radial-gradient(circle,#fff,rgb(255_210_87/.6)_40%,transparent_70%)]" style={{ opacity: 0, animation: `cs-flash 380ms ease-out ${T}ms forwards` }} />
        </>
      )}
      {kind === 'gold' && (
        <>
          <div className="absolute bottom-[10%] left-1/2 h-[900%] w-[70%] origin-bottom bg-gradient-to-t from-[#fff6c8] via-[#ffd257]/80 to-transparent" style={{ opacity: 0, filter: 'blur(1px)', animation: `cs-beam 700ms ease-out ${T - 180}ms forwards` }} />
          <div className="absolute inset-[2%]" style={{ animation: `cs-ascend 800ms ease-in ${T}ms both` }}>
            {piece()}
          </div>
          <div className="absolute -inset-[50%] rounded-full bg-[radial-gradient(circle,#fffbe6,rgb(255_210_87/.7)_35%,transparent_70%)]" style={{ opacity: 0, animation: `cs-flash 600ms ease-out ${T}ms forwards` }} />
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="absolute bottom-[15%] text-[clamp(8px,2.6vw,13px)] leading-none text-[#ffd257]" style={{ left: `${10 + ((i * 41) % 80)}%`, '--sx': `${((i % 5) - 2) * 20}%`, opacity: 0, animation: `cs-rise 1000ms ease-out ${T + (i % 5) * 70}ms forwards` }}>
              ✦
            </span>
          ))}
        </>
      )}
      <ValuePop type={victim.type} at={T + 60} />
    </div>
  )
}

/** A crackling bolt from the mage to the victim: two jagged paths flickering against each other. */
function Lightning({ color, left, top, dc, dr, T }) {
  const x0 = left / 12.5 + 0.5
  const y0 = top / 12.5 + 0.3
  const x1 = x0 + dc
  const y1 = y0 + dr + 0.2
  const len = Math.hypot(dc, dr)
  const steps = Math.max(5, Math.round(len * 4))
  const bolt = (seed) => {
    const pts = [[x0, y0]]
    for (let i = 1; i < steps; i++) {
      const f = i / steps
      const j = (Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1
      const off = (j - 0.5) * 0.55
      pts.push([x0 + dc * f + (-dr / len) * off, y0 + (y1 - y0) * f + (dc / len) * off])
    }
    pts.push([x1, y1])
    return 'M' + pts.map((p) => p.map((n) => n.toFixed(3)).join(' ')).join(' L')
  }
  const core = color === 'b' ? '#ffd0f0' : '#fffdf0'
  const glow = color === 'b' ? '#b62cff' : '#ffd75e'
  const start = T - 120
  return (
    <svg viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-30 size-full overflow-visible">
      {[
        [1, 'cs-zap'],
        [2, 'cs-zap-alt'],
      ].map(([seed, anim]) => (
        <g key={seed} style={{ opacity: 0, animation: `${anim} 700ms linear ${start}ms forwards` }}>
          <path d={bolt(seed)} stroke={glow} strokeWidth=".2" fill="none" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 .12px ${glow}) blur(.04px)` }} opacity=".75" />
          <path d={bolt(seed)} stroke={core} strokeWidth=".06" fill="none" strokeLinejoin="round" />
        </g>
      ))}
      <circle cx={x0} cy={y0} r=".32" fill={glow} style={{ opacity: 0, filter: 'blur(.08px)', animation: `cs-zap 700ms linear ${start}ms forwards` }} />
    </svg>
  )
}

/** Where the spear lands: a fiery blast and the victim breaking into pieces that fly apart. */
function ShatterFx({ victim, theme, left, top, T }) {
  const shards = [
    { clip: 'polygon(50% 50%, 0 0, 50% 0)', sx: '-70%', sy: '-110%', rot: '-140deg' },
    { clip: 'polygon(50% 50%, 50% 0, 100% 0)', sx: '60%', sy: '-120%', rot: '120deg' },
    { clip: 'polygon(50% 50%, 100% 0, 100% 55%)', sx: '120%', sy: '-40%', rot: '200deg' },
    { clip: 'polygon(50% 50%, 100% 55%, 100% 100%, 60% 100%)', sx: '110%', sy: '80%', rot: '90deg' },
    { clip: 'polygon(50% 50%, 60% 100%, 0 100%)', sx: '-40%', sy: '120%', rot: '-100deg' },
    { clip: 'polygon(50% 50%, 0 100%, 0 0)', sx: '-120%', sy: '20%', rot: '-220deg' },
  ]
  const embers = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2
    const d = 70 + (i % 4) * 22
    return { sx: `${Math.cos(a) * d}%`, sy: `${Math.sin(a) * d}%`, c: ['#fff3b0', '#ffb03a', '#ff5a1f'][i % 3] }
  })
  return (
    <div className="pointer-events-none absolute z-30 size-[12.5%]" style={{ left: `${left}%`, top: `${top}%` }}>
      {/* the victim stands until the spear lands */}
      <div className="absolute inset-[2%]" style={{ animation: `cs-hide 1ms linear ${T}ms forwards` }}>
        <Piece type={victim.type} color={victim.color} theme={theme} className="size-full" />
      </div>
      {shards.map((sh, i) => (
        <div
          key={i}
          className="absolute inset-[2%]"
          style={{ clipPath: sh.clip, '--sx': sh.sx, '--sy': sh.sy, '--rot': sh.rot, opacity: 0, animation: `cs-shard 700ms cubic-bezier(.2,.7,.4,1) ${T}ms forwards` }}
        >
          <Piece type={victim.type} color={victim.color} theme={theme} className="size-full" style={{ filter: 'brightness(1.6) sepia(.6) saturate(2.5) hue-rotate(-20deg)' }} />
        </div>
      ))}
      <div className="absolute -inset-[70%] rounded-full bg-[radial-gradient(circle,rgb(255_250_210/.95),rgb(255_150_40/.75)_32%,rgb(220_40_20/.35)_55%,transparent_72%)]" style={{ opacity: 0, animation: `cs-flash 520ms ease-out ${T}ms forwards` }} />
      {embers.map((e, i) => (
        <span
          key={i}
          className="absolute top-1/2 left-1/2 size-[13%] rounded-full"
          style={{ background: e.c, boxShadow: `0 0 8px ${e.c}`, '--sx': e.sx, '--sy': e.sy, opacity: 0, animation: `cs-spark 650ms ease-out ${T + (i % 4) * 30}ms forwards` }}
        />
      ))}
      {VALUE[victim.type] > 0 && (
        <span
          className="absolute top-0 left-1/2 text-[clamp(14px,4.5vw,22px)] font-black whitespace-nowrap text-[#ffd257] [-webkit-text-stroke:1.5px_#5a2a00] [text-shadow:0_2px_6px_rgb(0_0_0/.6)]"
          style={{ animation: `cs-float 1100ms ease-out ${T + 60}ms both` }}
        >
          −{VALUE[victim.type]}
        </span>
      )}
    </div>
  )
}

/** "SHAX!" bursting over the board when a king is attacked. */
function CheckBanner() {
  return (
    <span
      className="pointer-events-none absolute top-1/2 left-1/2 z-40 text-[clamp(34px,13vw,64px)] font-black tracking-[0.04em] text-[#ff453a] [-webkit-text-stroke:2.5px_#fff] [text-shadow:0_6px_24px_rgb(255_69_58/.7)]"
      style={{ animation: 'cs-banner 1300ms cubic-bezier(.2,.8,.3,1) 250ms both' }}
    >
      SHAX!
    </span>
  )
}

/** The board in its dark frame with ranks on the left and files underneath, as in the design. */
export function BoardFrame({ flipped, children }) {
  const files = flipped ? [...FILES].reverse() : [...FILES]
  const ranks = flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1]
  return (
    <div className="rounded-[18px] border border-[#c9a14a]/25 bg-[linear-gradient(160deg,#5a3722_0%,#3d2416_45%,#26160d_100%)] pt-[2.6%] pr-[2.6%] pb-[0.6%] pl-[0.8%] shadow-[0_28px_56px_-24px_rgb(0_0_0/.85),inset_0_1px_0_rgb(255_255_255/.08),inset_0_-2px_6px_rgb(0_0_0/.4)]">
      <div className="grid grid-cols-[clamp(16px,5%,26px)_1fr]">
        <div className="grid grid-rows-8">
          {ranks.map((r) => (
            <span key={r} className="flex items-center justify-center text-[11px] font-bold text-[#d9b766]">
              {r}
            </span>
          ))}
        </div>
        {children}
        <span />
        <div className="grid grid-cols-8 py-[1%]">
          {files.map((f) => (
            <span key={f} className="text-center text-[11px] font-bold text-[#d9b766]">
              {f}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
