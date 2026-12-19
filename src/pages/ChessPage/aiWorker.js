/* The computer's thinking runs here, off the main thread, so the board keeps animating while it
 * searches. */
import { Chess } from 'chess.js'
import { bestMove } from './chessLogic'

self.onmessage = ({ data: { id, fen, depth } }) => {
  const m = bestMove(new Chess(fen), depth)
  self.postMessage({ id, move: m ? { from: m.from, to: m.to, promotion: m.promotion } : null })
}
