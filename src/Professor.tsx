import { useEffect, useState, useRef } from 'react'
import { MessagesSquare } from 'lucide-react'
import { Engine, type Line } from './engine'
import { explain, pawnRule, observation } from './coach'
import { Chess } from 'chess.js'
type Props = { fen: string; note: string; line?: Line; assist?: () => void }
export function Professor(props: Props) {
  const [open, toggle] = useState(false)
  return (
    <section className="prof">
      <button aria-expanded={open} className="line" onClick={() => toggle(!open)}>
        <MessagesSquare />
        {open ? 'Fechar professor' : 'Perguntar ao professor'}
      </button>
      {open && <Panel key={props.fen} {...props} />}
    </section>
  )
}
function Panel({ fen, note, line, assist }: Props) {
  const [q, edit] = useState('')
  const [busy, wait] = useState(false)
  const [online, allow] = useState(false)
  const [messages, add] = useState<{ id: number; q: string; a: string }[]>([])
  const engine = useRef<Engine | null>(null)
  const saved = useRef<Line[]>(line ? [line] : [])
  const cancel = useRef<AbortController | null>(null)
  useEffect(
    () => () => {
      engine.current?.close()
      cancel.current?.abort()
    },
    [],
  )
  async function ask(question: string) {
    if (busy || !question.trim()) return
    wait(true)
    edit('')
    assist?.()
    const rule = pawnRule(fen, question)
    const threat = /amea|ataca|perigo/i.test(question)
    let lines = saved.current
    if (!lines.length && !rule && (!threat || online) && !new Chess(fen).isGameOver()) {
      try {
        const sf = (engine.current = new Engine())
        lines = saved.current = await sf.analyse(fen)
      } catch {
        /* hardware, offline or timeout */
      } finally {
        engine.current?.close()
      }
    }
    const facts = [rule, observation(fen), explain(fen, lines[0]), note].filter(
      (s): s is string => !!s,
    )
    const game = new Chess(fen)
    const text = game.isCheckmate()
      ? observation(fen)
      : game.isDraw()
        ? 'O jogo terminou empatado.'
        : explain(fen, lines[0])
    let a = rule || (threat ? observation(fen) : (note ? note + ' ' : '') + text)
    if (online && lines.length && !rule) {
      const controller = (cancel.current = new AbortController())
      const t = setTimeout(() => controller.abort(), 9500)
      try {
        const user = localStorage.getItem('chess-coach-device') || crypto.randomUUID()
        localStorage.setItem('chess-coach-device', user)
        const response = await fetch('/.netlify/functions/professor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fen, lines, facts, question, user }),
          signal: controller.signal,
        })
        if (response.ok) {
          const { order } = await response.json()
          if (
            Array.isArray(order) &&
            order.length &&
            order.every((i) => Number.isInteger(i) && facts[i])
          )
            a = order.map((i) => facts[i]).join(' ')
        }
      } catch {
        /* answer locally */
      } finally {
        clearTimeout(t)
      }
    }
    add((prev) => [...prev.slice(-3), { id: Date.now(), q: question, a }])
    wait(false)
  }
  return (
    <div className="notice">
      <strong>Vamos pensar juntos</strong>
      {messages.map((m) => (
        <div className="dialogue" key={m.id}>
          <b>{m.q}</b>
          <p>{m.a}</p>
        </div>
      ))}
      <div className="variants">
        {['Por que esse lance?', 'O que ele ameaça?'].map((x) => (
          <button disabled={busy} key={x} className="line" onClick={() => ask(x)}>
            {x}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          ask(q)
        }}
      >
        <input
          aria-label="Pergunta"
          placeholder="Por que o peão pode comer em c6?"
          maxLength={240}
          value={q}
          onChange={(e) => edit(e.target.value)}
        />
        <button className="secondary" disabled={!q.trim() || busy}>
          {busy ? 'Pensando…' : 'Perguntar'}
        </button>
      </form>
      <label>
        <input type="checkbox" checked={online} onChange={(e) => allow(e.target.checked)} />{' '}
        Permitir ajuda online
      </label>
      <p className="foot">
        {online
          ? 'Envia pergunta e posição ao serviço configurado. Não inclua dados pessoais. Se indisponível, respondo localmente.'
          : 'Respostas locais. ' + (assist ? 'Perguntar conta como dica.' : '')}
      </p>
    </div>
  )
}
