import { Listen } from './Listen'
import { useEffect, useRef, useState } from 'react'
import { Chess, type Move } from 'chess.js'
import { Board, position, describe, san } from './Board'
import { Head } from './Lesson'
import { Engine, type Line } from './engine'
import { explain } from './coach'
import { Professor } from './Professor'
import { unlock } from './sound'

type Moment = { fen: string; at: number; lost: number; move: Move; best: Line; reply?: Line }
const levels = ['Primeiros passos', 'Aprendiz', 'Praticante', 'Desafiante', 'Estrategista']
function pick(lines: Line[], board: Chess, level: number) {
  const chance = [0.55, 0.37, 0.18, 0.07, 0][level]
  if (Math.random() < chance) {
    const moves = board.moves({ verbose: true })
    return moves[Math.floor(Math.random() * moves.length)].lan
  }
  const range = [900, 450, 220, 110, 35][level]
  const viable = lines.filter((x) => x.score >= lines[0].score - range)
  return viable[Math.floor(Math.random() * viable.length)].pv[0]
}
function summary(m: Moment) {
  const prefix = m.move.color === 'w' ? 'Brancas' : 'Pretas'
  const heading = prefix + ' · ' + describe(m.move) + '. '
  if (m.move.san.endsWith('#')) return heading + 'O rei ficou sem defesa.'
  if (m.lost < 110)
    return (
      heading +
      (m.best.pv[0] === m.move.lan
        ? 'Era a primeira escolha do motor. '
        : 'Veja uma opção do motor. ') +
      explain(m.fen, m.best)
    )
  const answer = m.reply ? position([m.reply.pv[0]], m.move.after).last : undefined
  return (
    heading +
    (answer ? 'O rival pode responder com ' + describe(answer).toLowerCase() + '. ' : '') +
    'Compare com a sugestão do motor. ' +
    explain(m.fen, m.best)
  )
}
export function Bot({ exit }: { exit: () => void }) {
  const [side, select] = useState('w')
  const [level, set] = useState(0)
  const [speak, narrate] = useState(false)
  const [started, start] = useState(false)
  const [error, fail] = useState(false)
  const [moves, change] = useState<string[]>([])
  const [ended, finish] = useState(false)
  const [moments, remember] = useState<Moment[]>([])
  const [review, view] = useState<number>()
  const [ready, enable] = useState(false)
  const engine = useRef<Engine | null>(null)
  const before = useRef<Line | undefined>(undefined)
  const { board, last } = position(moves)
  const over = ended || board.isGameOver()
  const highlights = [...moments].sort((a, b) => b.lost - a.lost).slice(0, 5)
  const showing = review === undefined ? undefined : highlights[review]
  const latest = moments
    .slice(-2)
    .reverse()
    .find((m) => m.lost >= 110)
  const myTurn = board.turn() === side
  useEffect(() => {
    if (!started) return
    const sf = (engine.current = new Engine())
    return () => sf.close()
  }, [started])
  useEffect(() => {
    if (!started || ended) return
    let cancelled = false
    const current = position(moves)
    const b = current.board
    async function run() {
      enable(false)
      try {
        const lines = b.isGameOver()
          ? []
          : await engine.current!.analyse(
              b.fen(),
              b.turn() === side ? 1 : 4,
              [7, 8, 9, 10, 11][level],
            )
        if (cancelled) return
        const prev = before.current
        if (current.last && prev) {
          const score = b.isCheckmate() ? -30000 : (lines[0]?.score ?? 0)
          const lost =
            prev.pv[0] === current.last.lan
              ? 0
              : Math.max(
                  0,
                  Math.max(-1500, Math.min(1500, prev.score)) +
                    Math.max(-1500, Math.min(1500, score)),
                )
          const moment = {
            at: moves.length,
            fen: current.last.before,
            lost,
            move: current.last,
            best: prev,
            reply: lines[0],
          }
          remember((items) => [...items, moment])
        }
        before.current = lines[0]
        if (!lines.length) return
        if (b.turn() === side) enable(true)
        else {
          const move = pick(lines, b, level)
          await new Promise((r) => setTimeout(r, 480))
          if (!cancelled) change([...moves, move])
        }
      } catch {
        if (!cancelled) fail(true)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [moves, started, ended, side, level])
  function leave() {
    engine.current?.close()
    exit()
  }
  function end() {
    if (!window.confirm('Encerrar a partida e ver a revisão?')) return
    finish(true)
    engine.current?.close()
  }
  const outcome = board.isCheckmate()
    ? board.turn() === side
      ? 'Mate do rival'
      : 'Você deu mate!'
    : board.isDraw()
      ? 'Empate'
      : 'Partida encerrada'
  return (
    <main className="lesson">
      <Head title="Jogar com o bot" exit={leave} count={level + 1} total={5} />
      {!started ? (
        <>
          <h1>Partida de treino</h1>
          <p>
            Jogue sem relógio e reveja os momentos mais importantes no fim. O motor é baixado na
            primeira partida.
          </p>
          <fieldset>
            <legend>Sua cor</legend>
            {['w', 'b'].map((c) => (
              <button key={c} aria-pressed={c === side} onClick={() => select(c)}>
                {c === 'w' ? 'Brancas' : 'Pretas'}
              </button>
            ))}
          </fieldset>
          <fieldset>
            <legend>{levels[level]}</legend>
            {levels.map((name, i) => (
              <button
                key={name}
                aria-label={name}
                aria-pressed={i === level}
                onClick={() => set(i)}
              >
                {[400, 650, 900, 1150, 1400][i]}
              </button>
            ))}
          </fieldset>
          <p>Força aproximada. Os números servem de referência e não são ratings oficiais.</p>
          <label className="narrate">
            <input type="checkbox" checked={speak} onChange={(e) => narrate(e.target.checked)} />{' '}
            Comentar lances críticos
          </label>
          <button
            className="primary"
            onClick={() => {
              unlock()
              start(true)
            }}
          >
            Jogar agora
          </button>
        </>
      ) : (
        <>
          <div className="taskLine">
            <h2>
              {over
                ? outcome
                : error
                  ? 'Motor indisponível'
                  : myTurn && ready
                    ? 'Sua vez'
                    : myTurn
                      ? 'Preparando…'
                      : 'Bot pensando…'}
            </h2>
            <span className="side">{side === 'w' ? 'Brancas' : 'Pretas'}</span>
          </div>
          <Board
            board={showing ? new Chess(showing.fen) : board}
            last={showing ? undefined : last}
            side={side}
            hint={showing?.best.pv[0].slice(0, 4)}
            onMove={
              ready && myTurn && !over
                ? (m) => {
                    enable(false)
                    change([...moves, m.lan])
                  }
                : undefined
            }
          />
          {error && <p className="error">Conecte-se para carregar o motor e abra outra partida.</p>}
          {over ? (
            <>
              <div className="notice">
                <strong>Momentos importantes</strong>
                <div className="variants">
                  {highlights.map((m, i) => (
                    <button key={m.at} className="line" onClick={() => view(i)}>
                      {Math.ceil(m.at / 2)}
                      {m.move.color === 'w' ? '.' : '…'} {san(m.move)}
                    </button>
                  ))}
                </div>
                <p>
                  {showing
                    ? summary(showing)
                    : highlights.length
                      ? 'Selecione um lance. A seta mostra a sugestão do motor na posição anterior.'
                      : 'Ainda não há lances para comparar.'}
                </p>
              </div>
              <button className="primary" onClick={leave}>
                Voltar ao treino
              </button>
            </>
          ) : (
            <>
              {last && <p className="habit">{describe(last)}</p>}
              {speak && latest && latest.lost >= 110 && (
                <div className="notice">
                  <div className="between">
                    <strong>Momento crítico</strong>
                    <Listen text={summary(latest)} />
                  </div>
                  <p>{summary(latest)}</p>
                </div>
              )}
              <Professor fen={board.fen()} note="" line={ready ? before.current : undefined} />
              <button className="secondary full" onClick={end}>
                Encerrar e revisar
              </button>
            </>
          )}
        </>
      )}
    </main>
  )
}
