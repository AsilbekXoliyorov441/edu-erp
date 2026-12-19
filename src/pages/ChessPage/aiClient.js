import { Chess } from 'chess.js'
import { bestMove } from './chessLogic'

let worker = null
let seq = 0
const waiting = new Map()

function getWorker() {
  if (worker || typeof Worker === 'undefined') return worker
  try {
    worker = new Worker(new URL('./aiWorker.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => {
      waiting.get(data.id)?.(data.move)
      waiting.delete(data.id)
    }
  } catch {
    worker = null
  }
  return worker
}

/** The computer's move for a position, computed in a Web Worker (or here, if workers are off). */
export function thinkMove(fen, depth) {
  const w = getWorker()
  if (!w) {
    const m = bestMove(new Chess(fen), depth)
    return Promise.resolve(m ? { from: m.from, to: m.to, promotion: m.promotion } : null)
  }
  const id = ++seq
  return new Promise((resolve) => {
    waiting.set(id, resolve)
    w.postMessage({ id, fen, depth })
  })
}
