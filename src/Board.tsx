import { useState, useLayoutEffect, useRef, type PointerEvent } from 'react'
import { Chess, type Square, type Move, type PieceSymbol } from 'chess.js'

import { sound, unlock } from './sound'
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
  const root = useRef<HTMLDivElement>(null)
  const drag = useRef<{
    x: number
    y: number
    s: Square
    id: number
    active: boolean
    piece: SVGElement
  } | null>(null)
  const skip = useRef(false)
  const previous = useRef(board.fen())
  const order = side === 'w' ? squares : [...squares].reverse()
  useLayoutEffect(() => {
    const before = previous.current
    previous.current = board.fen()
    if (before === board.fen()) return
    select(undefined)
    promote([])
    if (!last || last.before !== before) return
    sound(last)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    function slide(from: Square, to: Square) {
      const a = order.indexOf(from),
        b = order.indexOf(to)
      const node = root.current?.querySelector<SVGElement>('[data-square="' + to + '"] svg')
      const size = (root.current?.clientWidth ?? 0) / 8
      node?.animate?.(
        [
          {
            transform:
              'translate(' +
              ((a % 8) - (b % 8)) * size +
              'px,' +
              (Math.floor(a / 8) - Math.floor(b / 8)) * size +
              'px)',
          },
          { transform: 'translate(0,0)' },
        ],
        { duration: 205, easing: 'ease-out' },
      )
    }
    slide(last.from, last.to)
    if (last.isKingsideCastle() || last.isQueensideCastle())
      slide(
        ((last.isKingsideCastle() ? 'h' : 'a') + last.from[1]) as Square,
        ((last.isKingsideCastle() ? 'f' : 'd') + last.from[1]) as Square,
      )
  }, [board, last, order])
  function begin(e: PointerEvent<HTMLButtonElement>, s: Square) {
    if (!e.isPrimary || e.button !== 0 || !onMove) return
    unlock()
    skip.current = false
    const piece = e.currentTarget.querySelector('svg')
    if (!piece || board.get(s)?.color !== board.turn()) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, s, id: e.pointerId, piece, active: false }
  }
  function move(e: PointerEvent) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y
    if (!d.active && Math.hypot(dx, dy) < 6) return
    d.active = true
    select(d.s)
    d.piece.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'
    d.piece.parentElement!.style.zIndex = '5'
  }
  function drop(e: PointerEvent) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (!d.active) return
    skip.current = true
    d.piece.style.transform = ''
    d.piece.parentElement!.style.zIndex = ''
    const r = root.current!.getBoundingClientRect()
    const x = Math.floor((8 * (e.clientX - r.left)) / r.width),
      y = Math.floor((8 * (e.clientY - r.top)) / r.height)
    if (e.type === 'pointerup' && x >= 0 && x < 8 && y >= 0 && y < 8) {
      const dest = order[y * 8 + x]
      const moves = board.moves({ square: d.s, verbose: true }).filter((m) => m.to === dest)
      if (moves.length > 1) promote(moves)
      else if (moves.length) play(moves[0])
      else select(undefined)
    } else select(undefined)
  }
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
    <div ref={root} className="board" aria-label="Tabuleiro">
      {order.map((s, i) => {
        const p = board.get(s)
        const target = options.some((m) => m.to === s)
        const style = [
          (i + Math.floor(i / 8)) % 2 ? 'dark' : 'light',
          last && [last.from, last.to].includes(s) ? 'last' : '',
          selected === s ? 'selected' : '',
          hint?.includes(s) ? 'hint' : '',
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
            style={{
              touchAction: onMove && p?.color === board.turn() ? 'pinch-zoom' : 'manipulation',
            }}
            onPointerDown={(e) => begin(e, s)}
            onPointerMove={move}
            onPointerUp={drop}
            onPointerCancel={drop}
            onClick={(e) => {
              if (!skip.current || !e.detail) {
                unlock()
                tap(s)
              }
              skip.current = false
            }}
          >
            {i % 8 === 0 && <small>{s[1]}</small>}
            {i >= 56 && <small className="file">{s[0]}</small>}
            {p && <Piece type={p.type} white={p.color === 'w'} />}
          </button>
        )
      })}
      {hint?.length === 4 && <Arrow order={order} move={hint} />}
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

function Arrow({ order, move }: { order: Square[]; move: string }) {
  const a = order.indexOf(move.slice(0, 2) as Square),
    b = order.indexOf(move.slice(2, 4) as Square)
  const x = (a % 8) + 0.5,
    y = Math.floor(a / 8) + 0.5,
    dx = (b % 8) - (a % 8),
    dy = Math.floor(b / 8) - Math.floor(a / 8),
    len = Math.hypot(dx, dy)
  return (
    <svg className="guide" viewBox="0 0 8 8" aria-hidden="true">
      <g
        transform={
          'translate(' + x + ' ' + y + ') rotate(' + (Math.atan2(dy, dx) * 180) / Math.PI + ')'
        }
      >
        <path
          d={'M.25 -.07 H' + (len - 0.36) + ' V-.22 L' + len + ' 0 l-.36 .22 V.07 H.25Z'}
          fill="#f88e16"
          stroke="#643422"
          strokeWidth=".025"
        />
      </g>
    </svg>
  )
}
