/* Chess sound effects, synthesised with Web Audio (no audio files). Each battle sound is
 * scheduled to land on the beats of its animation in Board2D (same T values, same slowdown). */
import { FX_SLOW } from './chessLogic'

let ctx = null
let noiseBuf = null

function audio() {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ctx) {
    ctx = new AC()
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

const at = (ms) => ctx.currentTime + (ms * FX_SLOW) / 1000

function env(g, t, peak, attack, dur) {
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
}

function tone(ms, { f, f2 = f, dur = 0.2, type = 'sine', gain = 0.2, attack = 0.005 }) {
  const t = at(ms)
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(f, t)
  if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + dur)
  env(g, t, gain, attack, dur)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + dur + 0.05)
}

function noise(ms, { dur = 0.2, filter = 'bandpass', f = 1000, f2 = f, q = 1, gain = 0.2, attack = 0.005 }) {
  const t = at(ms)
  const src = ctx.createBufferSource()
  src.buffer = noiseBuf
  const bq = ctx.createBiquadFilter()
  bq.type = filter
  bq.Q.value = q
  bq.frequency.setValueAtTime(f, t)
  if (f2 !== f) bq.frequency.exponentialRampToValueAtTime(f2, t + dur)
  const g = ctx.createGain()
  env(g, t, gain, attack, dur)
  src.connect(bq).connect(g).connect(ctx.destination)
  src.start(t, Math.random() * 0.5)
  src.stop(t + dur + 0.05)
}

/* Building blocks */
const tap = (ms) => {
  noise(ms, { dur: 0.06, f: 1900, q: 3, gain: 0.35 })
  tone(ms, { f: 260, f2: 180, dur: 0.07, gain: 0.18 })
}
const whoosh = (ms, dur = 0.35, gain = 0.22) => noise(ms, { dur, f: 350, f2: 2600, q: 1.4, gain, attack: dur * 0.6 })
const boom = (ms, gain = 0.5) => {
  tone(ms, { f: 140, f2: 38, dur: 0.5, gain })
  noise(ms, { dur: 0.45, filter: 'lowpass', f: 900, f2: 120, gain: gain * 0.7 })
}
const shatter = (ms) => {
  for (let i = 0; i < 6; i++) {
    noise(ms + i * 22, { dur: 0.12, filter: 'highpass', f: 2500 + i * 300, gain: 0.16 })
    tone(ms + i * 25, { f: 1800 + Math.random() * 2200, dur: 0.12, type: 'triangle', gain: 0.05 })
  }
}
const thunk = (ms) => {
  noise(ms, { dur: 0.08, filter: 'lowpass', f: 700, gain: 0.35 })
  tone(ms, { f: 110, f2: 70, dur: 0.1, gain: 0.25 })
}
const twang = (ms) => {
  tone(ms, { f: 200, f2: 120, dur: 0.18, type: 'triangle', gain: 0.18 })
  noise(ms, { dur: 0.25, f: 900, f2: 2400, q: 2, gain: 0.08, attack: 0.15 })
}
const shing = (ms) => {
  tone(ms, { f: 3100, dur: 0.35, type: 'sine', gain: 0.07 })
  tone(ms, { f: 4300, dur: 0.25, type: 'sine', gain: 0.05 })
  noise(ms, { dur: 0.06, filter: 'highpass', f: 4000, gain: 0.15 })
}
const zap = (ms, dur = 0.65) => {
  tone(ms, { f: 1600, f2: 180, dur: 0.18, type: 'sawtooth', gain: 0.12 })
  for (let i = 0; i < 12; i++) noise(ms + Math.random() * dur * 1000, { dur: 0.03 + Math.random() * 0.04, filter: 'highpass', f: 2000 + Math.random() * 4000, gain: 0.22 })
  tone(ms + 40, { f: 90, dur, type: 'sawtooth', gain: 0.05 })
}
const sizzle = (ms) => noise(ms, { dur: 0.9, filter: 'highpass', f: 5000, f2: 2500, gain: 0.08, attack: 0.05 })
const clang = (ms) => {
  for (const [f, g] of [[520, 0.16], [780, 0.12], [1170, 0.09], [1560, 0.06]]) tone(ms, { f, dur: 1.1, type: 'triangle', gain: g })
  noise(ms, { dur: 0.15, filter: 'highpass', f: 3000, gain: 0.2 })
}
const choir = (ms) => {
  for (const f of [261.6, 329.6, 392, 523.2]) tone(ms, { f, dur: 0.9, type: 'sine', gain: 0.06, attack: 0.35 })
}
const jingle = (ms) => {
  for (let i = 0; i < 8; i++) tone(ms + i * 45, { f: 2400 + Math.random() * 1800, dur: 0.18, type: 'triangle', gain: 0.05 })
}
const horn = (ms) => {
  tone(ms, { f: 660, dur: 0.16, type: 'square', gain: 0.07 })
  tone(ms + 170, { f: 880, dur: 0.3, type: 'square', gain: 0.07 })
}

/** A short horse whinny: a buzzy tone that wavers and falls. */
function neigh(ms) {
  const t = at(ms)
  const o = ctx.createOscillator()
  const lfo = ctx.createOscillator()
  const lfoGain = ctx.createGain()
  const bq = ctx.createBiquadFilter()
  const g = ctx.createGain()
  o.type = 'sawtooth'
  o.frequency.setValueAtTime(700, t)
  o.frequency.linearRampToValueAtTime(1100, t + 0.12)
  o.frequency.exponentialRampToValueAtTime(380, t + 0.55)
  lfo.frequency.value = 22
  lfoGain.gain.value = 60
  lfo.connect(lfoGain).connect(o.frequency)
  bq.type = 'bandpass'
  bq.frequency.value = 1400
  bq.Q.value = 1.2
  env(g, t, 0.12, 0.04, 0.6)
  o.connect(bq).connect(g).connect(ctx.destination)
  o.start(t)
  lfo.start(t)
  o.stop(t + 0.65)
  lfo.stop(t + 0.65)
}

/* Per attack, with the same impact time T (ms) as ATTACKS in Board2D. */
const ATTACK_SOUNDS = {
  p: () => {
    whoosh(90, 0.4)
    boom(460, 0.4)
    shatter(470)
  },
  r: () => {
    for (let i = 0; i < 5; i++) {
      const arrive = 600 - (4 - i) * 45
      twang(arrive - 340)
      thunk(arrive)
    }
    thunk(1000)
  },
  b: () => {
    zap(210)
    sizzle(330)
  },
  n: () => {
    // gallop: three quick hoof clops, then the horse neighs as it leaps
    for (const [ms, f] of [[0, 900], [70, 750], [140, 1000]]) {
      noise(ms, { dur: 0.05, f, q: 6, gain: 0.32 })
      tone(ms, { f: f / 3, f2: f / 5, dur: 0.06, type: 'triangle', gain: 0.14 })
    }
    neigh(150)
    // heavy landing: deep ground stomp, rumble and rolling stones (no explosion)
    tone(560, { f: 75, f2: 32, dur: 0.6, gain: 0.55 })
    noise(560, { dur: 0.7, filter: 'lowpass', f: 260, f2: 60, gain: 0.45 })
    for (let i = 0; i < 6; i++) noise(600 + i * 55, { dur: 0.07, f: 500 + Math.random() * 500, q: 4, gain: 0.12 })
  },
  q: () => {
    for (let i = 0; i < 5; i++) {
      const arrive = 640 - (4 - i) * 45
      noise(arrive - 480, { dur: 0.45, f: 2200, f2: 3400, q: 6, gain: 0.07, attack: 0.3 })
      shing(arrive)
    }
    shatter(650)
  },
  k: () => {
    choir(240)
    whoosh(240, 0.38, 0.2)
    clang(620)
    boom(620, 0.45)
    jingle(720)
  },
}

/** Play the sound of one move: a tap, a capture (by attacker, when `hero`), and a horn on check. */
export function playMoveSound({ type, capture, hero, check }) {
  if (!audio()) return
  if (capture && hero && ATTACK_SOUNDS[type]) ATTACK_SOUNDS[type]()
  else if (capture) {
    whoosh(120, 0.2)
    thunk(200)
    shatter(210)
  } else tap(0)
  if (check) horn(capture ? 900 : 250)
}

/** Unlock audio on the first tap (browsers start it suspended). */
export function primeAudio() {
  audio()
}
