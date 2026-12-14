import { useState } from 'react'
import { Chess, type Square, type Move, type PieceSymbol } from 'chess.js'

const names: Record<PieceSymbol, string> = {
  b: 'bispo',
  q: 'dama',
  r: 'torre',
  n: 'cavalo',
  k: 'rei',
  p: 'peão',
}
const ranks = '87654321',
  files = 'abcdefgh'
const squares = Array.from(
  { length: 64 },
  (_, i) => (files[i % 8] + ranks[Math.floor(i / 8)]) as Square,
)

export function Piece({ type, white }: { type: PieceSymbol; white: boolean }) {
  const ink = '#211e36',
    accent = white ? ink : '#f7f5ff'
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      fill={white ? '#fffdf4' : '#353147'}
      stroke={ink}
      strokeWidth="2.2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {type === 'p' && (
        <path d="M12 38q0-8 7-13-3-1-3-3t3-3a7 7 0 1 1 10 0q3 1 3 3t-3 3q7 5 7 13Z" />
      )}
      {type === 'r' && (
        <>
          <path d="M12 38l3-6V21l-5-5V7h6v5h5V7h6v5h5V7h6v9l-5 5v11 0l3 6Z" />
          <path stroke={accent} d="M16 21h16M16 32h16" />
        </>
      )}
      {type === 'n' && (
        <>
          <path d="M12 38q1-6 12-14l-9 3-5 3-4-6 8-10 5-3-1-6 7 4 5-4 1 6q10 4 9 27Z" />
          <path d="M29 15q7 5 6 17M10 24l1-1" fill="none" stroke={accent} />
          <circle cx="19" cy="17" r="1.7" fill={accent} stroke="none" />
        </>
      )}
      {type === 'b' && (
        <>
          <path d="M11 38q1-6 7-9v-3q-12-5 6-19 18 14 6 19v3q6 3 7 9Z" />
          <circle cx="24" cy="6" r="3" />
          <path stroke={accent} d="M19 28h10m0-14-6 7" />
        </>
      )}
      {type === 'q' && (
        <>
          <path d="m12 37 2-6-7-16 11 9-2-13 8 12 8-12-2 13 11-9-7 16 2 6Z" />
          {[
            [7, 14],
            [16, 10],
            [32, 10],
            [41, 14],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="2.7" />
          ))}
          <path stroke={accent} d="M15 31q9-3 18 0" fill="none" />
        </>
      )}
      {type === 'k' && (
        <>
          <path d="M24 4v10m-5-6h10" strokeWidth="3" />
          <path d="M12 38l2-8Q0 12 18 18l6 4 6-4q18-6 4 12l2 8Z" />
          <path d="M24 26Q12 13 24 13t0 13Z" />
          <path stroke={accent} fill="none" d="M15 30q9-4 18 0M15 34q9-4 18 0" />
        </>
      )}
      <rect x={type === 'p' ? 11 : 9} y="37" width={type === 'p' ? 26 : 30} height="5" rx="2.5" />
    </svg>
  )
}

export function describe(m: Move) {
  if (m.isKingsideCastle()) return 'Roque curto'
  const name = names[m.piece]
  return (
    name[0].toUpperCase() +
    name.slice(1) +
    ' de ' +
    m.from +
    (m.captured ? ' captura ' + names[m.captured] + ' em ' : ' para ') +
    m.to +
    (m.promotion ? ', promoção a ' + names[m.promotion] : '') +
    (m.san.endsWith('#') ? ', xeque-mate' : m.san.endsWith('+') ? ', xeque' : '')
  )
}
export function san(m: Move) {
  return m.san.replace(/[KQRBN]/g, (l) => ({ K: 'R', Q: 'D', R: 'T', B: 'B', N: 'C' })[l]!)
}
export function position(moves: string[], fen?: string) {
  const board = new Chess(fen)
  const history = moves.map((m) => board.move(m))
  return { board, history, last: history.at(-1) }
}

type Props = { board: Chess; side: string; last?: Move; onMove?: (m: Move) => void; hint?: string }
export function Board({ board, side, last, onMove, hint }: Props) {
  const [selected, select] = useState<Square>()
  const [promos, promote] = useState<Move[]>([])
  const options = selected ? board.moves({ square: selected, verbose: true }) : []
  function play(m: Move) {
    select(undefined)
    promote([])
    onMove?.(m)
  }
  function tap(s: Square) {
    const moves = options.filter((m) => m.to === s)
    if (moves.length > 1) promote(moves)
    else if (moves.length) play(moves[0])
    else select(s !== selected && board.get(s)?.color === board.turn() ? s : undefined)
  }
  return (
    <div className="board" aria-label="Tabuleiro">
      {(side === 'w' ? squares : [...squares].reverse()).map((s, i) => {
        const p = board.get(s)
        const target = options.some((m) => m.to === s)
        const style = [
          (i + Math.floor(i / 8)) % 2 ? 'dark' : 'light',
          last && [last.from, last.to].includes(s) ? 'last' : '',
          selected === s ? 'selected' : '',
          hint?.startsWith(s) ? 'hint' : '',
          target ? (p ? 'capture' : 'dot') : '',
          p?.type === 'k' && p.color === board.turn() && board.inCheck() ? 'check' : '',
        ].join(' ')
        return (
          <button
            type="button"
            key={s}
            data-square={s}
            className={style}
            disabled={!onMove}
            aria-label={
              s +
              (p ? ', ' + names[p.type] + (p.color === 'w' ? ' das brancas' : ' das pretas') : '') +
              (target ? ', destino' : '')
            }
            onClick={() => tap(s)}
          >
            {i % 8 === 0 && <small>{s[1]}</small>}
            {i >= 56 && <small className="file">{s[0]}</small>}
            {p && <Piece type={p.type} white={p.color === 'w'} />}
          </button>
        )
      })}
      {!!promos.length && (
        <div className="promotion">
          <strong>Escolha a promoção</strong>
          <div>
            {promos.map((m) => (
              <button key={m.lan} aria-label={names[m.promotion!]} onClick={() => play(m)}>
                <Piece type={m.promotion!} white={side === 'w'} />
              </button>
            ))}
          </div>
          <button onClick={() => promote([])}>Cancelar</button>
        </div>
      )}
    </div>
  )
}
