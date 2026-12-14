import { useState, useEffect } from 'react'
import { type Move } from 'chess.js'
import {
  ArrowRight,
  Check,
  Lightbulb,
  Volume2,
  X,
  RotateCcw,
  Square,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Board, describe, san, position } from './Board'
import { type Puzzle, type Opening } from './progress'

function Listen({ text }: { text: string }) {
  const [status, set] = useState('')
  useEffect(() => {
    set('')
    return () => window.speechSynthesis?.cancel()
  }, [text])
  function speak() {
    const synth = window.speechSynthesis
    if (!synth || !window.SpeechSynthesisUtterance) return set('Voz indisponível')
    synth.cancel()
    if (status === 'Parar') return set('')
    const speech = new SpeechSynthesisUtterance(text.replace(/\b([a-h])([1-8])\b/g, '$1 $2'))
    const voices = synth
      .getVoices()
      .filter((v) => v.lang.toLowerCase().startsWith('pt') && v.localService)
    const voice = voices.find((v) => v.lang.toLowerCase().includes('br')) || voices[0]
    if (voice) speech.voice = voice
    speech.lang = voice?.lang || 'pt-BR'
    speech.rate = 0.94
    speech.onend = () => set('')
    speech.onerror = () => set('Voz indisponível')
    set('Parar')
    synth.speak(speech)
  }
  return (
    <button className="listen" onClick={speak}>
      {status === 'Parar' ? <Square /> : <Volume2 />}
      {status || 'Ouvir'}
    </button>
  )
}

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
  const [help, setHelp] = useState(false)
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
    goTop()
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
          'Tente outro lance.',
      )
      return
    }
    if (index === p.moves.length - 1) return end(failed)
    setError('')
    setHelp(false)
    setIndex(index + 2)
  }
  if (!finished)
    return (
      <>
        <div className="taskLine">
          <h2>
            {index > 1
              ? 'Agora, conclua!'
              : p.group === 0
                ? 'Dê mate em 1'
                : p.group === 4
                  ? 'Dê mate em 2'
                  : 'Ache o melhor lance'}
          </h2>
          <Side white={side === 'w'} />
        </div>
        <Board
          key={index}
          board={board}
          side={side}
          last={last}
          onMove={play}
          hint={help ? p.moves[index] : undefined}
        />
        <div className="notice" aria-live="polite">
          <strong>{index > 1 ? 'Boa! Resposta do rival' : 'Último lance do rival'}</strong>
          <div>{describe(last!)}</div>
          {error && <p className="error">{error}</p>}
          {help && <p>Comece pela peça em {p.moves[index].slice(0, 2)}. Ela está destacada.</p>}
        </div>
        <div className="pair">
          <button
            className="secondary"
            onClick={() => {
              miss()
              setHelp(true)
            }}
          >
            <Lightbulb />
            Dica
          </button>
          <button className="secondary" onClick={() => end(true)}>
            Ver solução
          </button>
        </div>
        <p className="foot">
          Toque na peça e depois no destino. Com ajuda ou erro, a posição volta para revisão.
        </p>
      </>
    )
  const moves = position(replay.line, p.fen).history
  const correct = replay.line[1] === p.moves[1]
  function view(line: string[], step: number) {
    show({ line, step })
    goTop()
  }
  return (
    <>
      <div className="taskLine">
        <h2>{failed || missed ? 'Vamos revisar' : 'Muito bem!'}</h2>
        <Listen text={p.why + ' ' + p.errors + ' ' + p.lesson} />
      </div>
      <div className="replay">
        <Board board={board} side={side} last={last} />
      </div>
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
      <article>
        <h2>{p.title}</h2>
        <button className="line" onClick={() => view(p.moves, 1)}>
          <RotateCcw />
          Rever {position(p.moves, p.fen).history.slice(1).map(san).join(' · ')}
        </button>
        <h3>Por que funciona?</h3>
        <p>{p.why}</p>
        <h3>Por que não jogar assim?</h3>
        <p>{p.errors}</p>
        <div className="variants">
          {p.steps[0].alts.map((a) => {
            const line = [p.moves[0], ...a.pv.slice(0, 4)]
            return (
              <button key={line[1]} className="line" onClick={() => view(line, 2)}>
                {position(line, p.fen).history.slice(1, 3).map(san).join(' → ')}
                <ChevronRight />
              </button>
            )
          })}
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
      <div className="sticky">
        <button className="primary" onClick={next}>
          {label}
          <ArrowRight />
        </button>
      </div>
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
  complete: () => void
}) {
  const [repeat, start] = useState(false)
  const [step, set] = useState(1)
  const [info, say] = useState('')
  const initial = o.side === 'w' ? 0 : 1
  const done = step > o.line.length
  const { board, last } = position(o.line.slice(0, step).map((x) => x[0]))
  function play(m: Move) {
    if (m.lan !== o.line[step][0]) return say('Nesta linha, tente de novo. ' + o.line[step][1])
    say('')
    if (step === o.line.length - 1) complete()
    set(step + 2)
  }
  const note =
    info ||
    (done
      ? o.plan
      : repeat
        ? last
          ? 'O rival jogou ' + describe(last!).toLowerCase() + '. Qual é sua resposta?'
          : 'Jogue o primeiro lance das brancas.'
        : o.line[step - 1][1])
  function reset() {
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
        key={step}
        board={board}
        side={o.side}
        last={last}
        onMove={repeat && !done ? play : undefined}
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
          <Listen text={(!repeat ? describe(last!) + '. ' : '') + note} />
        </div>
        <p aria-live="polite">
          {!repeat && describe(last!) + '. '}
          {note}
        </p>
      </div>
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
        <button className="secondary full" onClick={() => say(o.line[step][1])}>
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
            onClick={step === o.line.length ? reset : () => set(step + 1)}
          >
            {step === o.line.length ? 'Repetir linha' : 'Próximo'}
            <ArrowRight />
          </button>
        </div>
      )}
    </>
  )
}
