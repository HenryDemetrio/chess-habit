import { Professor } from './Professor'
import { useState, useEffect } from 'react'
import { type Move } from 'chess.js'
import { ArrowRight, Check, Lightbulb, X, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react'
import { Board, describe, san, position } from './Board'
import { type Puzzle, type Opening } from './progress'

import { Listen } from './Listen'
import { question, terms } from './ideas'
import { unlock } from './sound'
export function Head({
  title,
  exit,
  count,
  total,
}: {
  title: string
  exit: () => void
  count: number
  total: number
}) {
  return (
    <header className="lessonHead">
      <button aria-label="Sair" onClick={exit}>
        <X />
      </button>
      <strong>{title}</strong>
      <span>
        {count}/{total}
      </span>
    </header>
  )
}
function Side({ white }: { white: boolean }) {
  return (
    <span className="side">
      <i className={white ? 'white' : ''} />
      {white ? 'Brancas' : 'Pretas'}
    </span>
  )
}
function goTop() {
  window.scrollTo(0, 0)
}
type Result = 'solved' | 'assisted' | 'miss'
type PuzzleProps = {
  p: Puzzle
  missed: boolean
  report: (r: Result) => void
  next: () => void
  label: string
}
export function Exercise({ p, missed, report, next, label }: PuzzleProps) {
  const [index, setIndex] = useState(1)
  const [error, setError] = useState('')
  const [help, setHelp] = useState(0)
  const [answer, choose] = useState('')
  const plan = question(p)
  const waiting = plan && !answer
  const replying = index % 2 === 0
  useEffect(() => {
    if (!replying) return
    const timer = setTimeout(() => setIndex((n) => n + 1), 470)
    return () => clearTimeout(timer)
  }, [replying])
  const [failed, fail] = useState(missed)
  const [finished, finish] = useState(false)
  const [replay, show] = useState({ line: p.moves, step: p.moves.length })
  const side = p.fen.split(' ')[1] === 'b' ? 'w' : 'b'
  const { board, last, history } = finished
    ? position(replay.line.slice(0, replay.step), p.fen)
    : position(p.moves.slice(0, index), p.fen)
  const step = p.steps[(index - 1) / 2]
  function miss() {
    if (!failed) report('miss')
    fail(true)
  }
  function end(assisted: boolean, line = p.moves) {
    finish(true)
    fail(assisted)
    show({ line, step: line.length })
    report(assisted ? 'assisted' : 'solved')
  }
  function play(m: Move) {
    if (m.lan !== p.moves[index]) {
      if (m.san.endsWith('#')) return end(failed, [...p.moves.slice(0, index), m.lan])
      miss()
      const alt = step.alts.find((a) => a.pv[0] === m.lan)
      const reply = alt && position(alt.pv.slice(0, 2), board.fen()).last
      setError(
        describe(m) +
          '. ' +
          (reply ? 'Uma resposta forte seria ' + describe(reply).toLowerCase() + '. ' : '') +
          (reply && alt && alt.score < -29000
            ? 'O rival tem mate forçado. '
            : reply && p.group === 0
              ? 'O rei escapou do mate imediato. '
              : '') +
          'Tente outro lance.',
      )
      return
    }
    if (index === p.moves.length - 1) return end(failed)
    setError('')
    setHelp(0)
    setIndex(index + 1)
  }
  const moves = position(replay.line, p.fen).history
  const altStep = p.steps.findIndex((_, i) => replay.line[2 * i + 1] !== p.moves[2 * i + 1])
  const branch =
    altStep >= 0
      ? p.steps[altStep].alts.find((a) => a.pv[0] === replay.line[2 * altStep + 1])
      : undefined
  const correct = replay.line.every((m, i) => m === p.moves[i])
  function view(line: string[], step: number) {
    show({ line, step })
    goTop()
  }
  return (
    <>
      <div className="taskLine" data-puzzle={p.id}>
        {finished ? (
          <>
            <h2>{failed || missed ? 'Vamos revisar' : 'Muito bem!'}</h2>
            <Listen clip={p.id} text={p.why} />
          </>
        ) : (
          <>
            <h2>
              {waiting
                ? 'Pense antes'
                : replying
                  ? 'Boa jogada!'
                  : index > 1
                    ? 'Agora, conclua!'
                    : p.group === 0
                      ? 'Dê mate em 1'
                      : p.group === 4
                        ? 'Dê mate em 2'
                        : 'Ache o melhor lance'}
            </h2>
            <Side white={side === 'w'} />
          </>
        )}
      </div>
      <Board
        board={board}
        side={side}
        last={last}
        onMove={finished || waiting || replying ? undefined : play}
        hint={
          finished
            ? replay.line[replay.step]?.slice(0, 4)
            : help >= 2
              ? p.moves[index]?.slice(0, help === 2 ? 2 : 4)
              : undefined
        }
      />
      {!finished ? (
        waiting ? (
          <div className="notice quiz">
            <strong>Qual é o plano nesta posição?</strong>
            {plan.answers.map((a) => (
              <button
                key={a}
                className="secondary"
                data-answer={a}
                onClick={() => {
                  unlock()
                  choose(a)
                  if (a !== plan.right) miss()
                }}
              >
                {a}
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="notice" aria-live="polite">
              <strong>
                {replying ? 'Seu lance' : index > 1 ? 'Resposta do rival' : 'Último lance do rival'}
              </strong>
              <div>{describe(last!)}</div>
              {answer && index === 1 && plan && (
                <p>
                  <b>
                    {answer === plan.right ? 'Isso! ' : 'Quase. '}
                    {plan.right}.
                  </b>{' '}
                  {terms[p.theme]}
                </p>
              )}
              {error && <p className="error">{error}</p>}
              {help > 0 && (
                <p>
                  {terms[p.theme]}{' '}
                  {help >= 2 && 'Comece pela peça em ' + p.moves[index].slice(0, 2) + '. '}{' '}
                  {help === 3 && 'Leve até ' + p.moves[index].slice(2, 4) + '.'}
                </p>
              )}
            </div>
            <div className="pair">
              <button
                className="secondary"
                disabled={replying || help === 3}
                onClick={() => {
                  miss()
                  setHelp(help + 1)
                }}
              >
                <Lightbulb />
                {['Dica', 'Ver peça', 'Ver destino', 'Com ajuda'][help]}
              </button>
              <button className="secondary" disabled={replying} onClick={() => end(true)}>
                Ver solução
              </button>
            </div>
            {!replying && (
              <Professor fen={board.fen()} line={step.best} note={p.why} assist={miss} />
            )}
            <p className="foot">
              Toque na peça e no destino ou arraste. Com ajuda ou erro, a posição volta para
              revisão.
            </p>
          </>
        )
      ) : (
        <>
          <div className="viewer">
            <button
              aria-label="Lance anterior"
              disabled={replay.step <= 1}
              onClick={() => view(replay.line, replay.step - 1)}
            >
              <ChevronLeft />
            </button>
            <div>
              <b>
                {replay.step === 1 ? 'Posição inicial' : correct ? 'Solução' : 'Alternativa'} ·{' '}
                {replay.step - 1}/{moves.length - 1}
              </b>
              <div>{describe(history.at(-1)!)}</div>
            </div>
            <button
              aria-label="Lance seguinte"
              disabled={replay.step === moves.length}
              onClick={() => view(replay.line, replay.step + 1)}
            >
              <ChevronRight />
            </button>
          </div>
          {branch && (
            <div className="notice">
              <strong>O que muda?</strong>
              <p>
                {branch.score < -29000
                  ? 'Essa alternativa permite mate ao rival.'
                  : branch.score < -150
                    ? 'O rival passa a ter vantagem nesta linha.'
                    : p.steps[altStep].best.score > 29000
                      ? 'O mate forçado da solução escapa nesta linha.'
                      : 'A vantagem da solução diminui. Compare a resposta do rival nas duas linhas.'}
              </p>
              <button className="line" onClick={() => view(p.moves, 2 * altStep + 2)}>
                Comparar com o lance certo
              </button>
            </div>
          )}
          <article>
            <h2>{p.title}</h2>
            <button className="line" onClick={() => view(p.moves, 1)}>
              <RotateCcw />
              Rever {position(p.moves, p.fen).history.slice(1).map(san).join(' · ')}
            </button>
            <p>
              <b>{p.theme}.</b> {terms[p.theme]}
            </p>
            <h3>Por que funciona?</h3>
            <p>{p.why}</p>
            <h3>Por que não jogar assim?</h3>
            <p>{p.errors}</p>
            <div className="variants">
              {p.steps.flatMap((part, i) =>
                part.alts.map((a) => {
                  const start = i * 2 + 1
                  const line = [...p.moves.slice(0, start), ...a.pv.slice(0, 4)]
                  return (
                    <button
                      key={start + a.pv[0]}
                      className="line"
                      onClick={() => view(line, start + 1)}
                    >
                      {position(line, p.fen)
                        .history.slice(start, start + 2)
                        .map(san)
                        .join(' → ')}
                      <ChevronRight />
                    </button>
                  )
                }),
              )}
            </div>
            <div className="take">
              <strong>
                <Lightbulb />
                Para lembrar
              </strong>
              {p.lesson}
            </div>
            <small>
              Lichess · {p.id} · Rating do exercício {p.rating}
            </small>
          </article>
          <Professor fen={board.fen()} note={correct ? p.why : p.errors} />
          <div className="sticky">
            <button className="primary" onClick={next}>
              {label}
              <ArrowRight />
            </button>
          </div>
        </>
      )}
    </>
  )
}

export function Study({
  o,
  exit,
  complete,
}: {
  o: Opening
  exit: () => void
  complete: (clean: boolean) => void
}) {
  const [repeat, start] = useState(false)
  const [step, set] = useState(1)
  const [info, say] = useState('')
  const [assisted, help] = useState(false)
  const [busy, wait] = useState(false)
  useEffect(() => {
    if (!busy) return
    const timer = setTimeout(() => {
      set((n) => n + 1)
      wait(false)
    }, 470)
    return () => clearTimeout(timer)
  }, [busy])
  const initial = o.side === 'w' ? 0 : 1
  const done = step > o.line.length
  const { board, last } = position(o.line.slice(0, step).map((x) => x[0]))
  function play(m: Move) {
    if (m.lan !== o.line[step][0]) {
      help(true)
      return say('Nesta linha, tente de novo. ' + o.line[step][1])
    }
    say('')
    if (step === o.line.length - 1) {
      complete(!assisted)
      set(step + 2)
    } else {
      set(step + 1)
      wait(true)
    }
  }
  const note =
    (busy ? o.line[step - 1][1] : info) ||
    (done
      ? o.plan
      : repeat
        ? last
          ? 'O rival jogou ' + describe(last!).toLowerCase() + '. Qual é sua resposta?'
          : 'Jogue o primeiro lance das brancas.'
        : o.line[step - 1][1])
  function reset() {
    help(false)
    set(initial)
    start(true)
    say('')
    goTop()
  }
  return (
    <>
      <Head
        exit={exit}
        title={o.name}
        count={repeat ? Math.min(5, Math.floor((step - initial) / 2) + 1) : step}
        total={repeat ? 5 : o.line.length}
      />
      <div className="taskLine">
        <h2>{done ? 'Linha completa!' : repeat ? 'Agora é sua vez' : 'Aprenda os lances'}</h2>
        <Side white={o.side === 'w'} />
      </div>
      <Board
        board={board}
        side={o.side}
        last={last}
        onMove={repeat && !done && !busy ? play : undefined}
        hint={info ? o.line[step][0] : undefined}
      />
      <div className="notice">
        <div className="between">
          <b>
            {done
              ? 'Plano da abertura'
              : repeat
                ? 'Repita a linha'
                : (last!.color === 'w' ? 'Brancas' : 'Pretas') + ' · ' + san(last!)}
          </b>
          <Listen
            clip={!repeat || info || busy ? o.id + '-' + (info ? step + 1 : step) : undefined}
            text={note}
          />
        </div>
        <p aria-live="polite">
          {!repeat && describe(last!) + '. '}
          {note}
        </p>
      </div>
      <Professor
        fen={board.fen()}
        note={repeat && !done ? o.line[step]?.[1] || o.plan : note}
        assist={repeat && !done ? () => help(true) : undefined}
      />
      {(done || (!repeat && step === o.line.length)) && (
        <div className="take">
          <strong>Cuidado com a armadilha</strong>
          {o.trap}
        </div>
      )}
      {done ? (
        <div className="pair">
          <button className="secondary" onClick={reset}>
            Repetir
          </button>
          <button className="primary" onClick={exit}>
            <Check />
            Concluir
          </button>
        </div>
      ) : repeat ? (
        <button
          className="secondary full"
          disabled={busy}
          onClick={() => {
            help(true)
            say(o.line[step][1])
          }}
        >
          <Lightbulb />
          Ver dica
        </button>
      ) : (
        <div className="pair">
          <button className="secondary" disabled={step === 1} onClick={() => set(step - 1)}>
            <ChevronLeft />
            Voltar
          </button>
          <button
            className="primary"
            onClick={() => {
              unlock()
              if (step === o.line.length) reset()
              else set(step + 1)
            }}
          >
            {step === o.line.length ? 'Repetir linha' : 'Próximo'}
            <ArrowRight />
          </button>
        </div>
      )}
    </>
  )
}
