import { Chess } from 'chess.js'
export type Line = { score: number; pv: string[] }
export class Engine {
  private worker = new Worker('/engine/stockfish-19-lite-single.js')
  private pending?: (e: Error) => void
  private closed = false
  close() {
    this.closed = true
    this.pending?.(new Error('Encerrado'))
    this.worker.terminate()
  }
  analyse(fen: string, count = 3, depth = 10) {
    return new Promise<Line[]>((resolve, reject) => {
      if (this.closed || this.pending) return reject(new Error('Motor ocupado'))
      const lines = new Map<number, Line>()
      const w = this.worker
      const fail = (e: Error) => {
        clearTimeout(timer)
        this.pending = undefined
        reject(e)
      }
      const timer = setTimeout(() => fail(new Error('Tempo esgotado')), 25000)
      this.pending = fail
      w.onerror = () => fail(new Error('Stockfish indisponível'))
      w.onmessage = ({ data }) => {
        const s = String(data)
        if (s === 'uciok') {
          w.postMessage('setoption name MultiPV value ' + count)
          w.postMessage('isready')
        } else if (s === 'readyok') {
          w.postMessage('position fen ' + fen)
          w.postMessage('go depth ' + depth)
        } else if (s.startsWith('info ')) {
          const match = /multipv (\d+).*?score (cp|mate) (-?\d+).*? pv (.+)/.exec(s)
          if (!match) return
          const [, rank, kind, value, sequence] = match
          const score =
            kind === 'cp' ? Number(value) : Math.sign(+value) * (30000 - Math.abs(+value))
          const pv = sequence.trim().split(/\s+/).slice(0, 6)
          const board = new Chess(fen)
          try {
            for (const move of pv) board.move(move)
          } catch {
            return
          }
          lines.set(+rank, { score, pv })
        } else if (s.startsWith('bestmove ')) {
          if (!lines.has(1)) return fail(new Error('Sem análise'))
          clearTimeout(timer)
          this.pending = undefined
          resolve([...lines.keys()].sort((a, b) => a - b).map((n) => lines.get(n)!))
        }
      }
      w.postMessage('uci')
    })
  }
}
