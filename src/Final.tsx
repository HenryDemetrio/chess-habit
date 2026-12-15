import { Professor } from './Professor'
import { useState } from 'react'
import { ArrowRight, Lightbulb } from 'lucide-react'
import { Board, position, describe } from './Board'
import { Head } from './Lesson'
import { Listen } from './Listen'
import finals from './finals.json'
export function Final({
  index,
  exit,
  complete,
}: {
  index: number
  exit: () => void
  complete: (id: string) => void
}) {
  const [i, set] = useState(index)
  const f = finals[i]
  const [done, finish] = useState(false)
  const [hint, give] = useState(false)
  const [error, tell] = useState('')
  const { board, last } = position(done ? [f.move] : [], f.fen)
  return (
    <main className="lesson">
      <Head title="Finais básicos" count={i + 1} total={finals.length} exit={exit} />
      <div className="taskLine">
        <h2>{f.name}</h2>
        {done ? (
          <Listen text={f.why} clip={f.id} />
        ) : (
          <span className="side">
            <i className="white" />
            Brancas
          </span>
        )}
      </div>
      <Board
        board={board}
        side="w"
        last={last}
        hint={!done && hint ? f.move.slice(0, 4) : undefined}
        onMove={
          done
            ? undefined
            : (m) => {
                if (m.lan !== f.move) return tell(describe(m) + '. ' + f.hint)
                finish(true)
                complete(f.id)
              }
        }
      />
      <div className="notice">
        <strong>{done ? 'Por que funciona?' : 'Sua missão'}</strong>
        <p>{done ? f.why : f.plan}</p>
        {!done && <p className="error">{error || (hint ? f.hint : '')}</p>}
      </div>
      <Professor fen={board.fen()} note={f.why} />
      {done ? (
        <button
          className="primary"
          onClick={() => {
            if (i === finals.length - 1) return exit()
            set(i + 1)
            finish(false)
            give(false)
            tell('')
          }}
        >
          {i === finals.length - 1 ? 'Concluir' : 'Próximo final'}
          <ArrowRight />
        </button>
      ) : (
        <button className="secondary full" onClick={() => give(true)}>
          <Lightbulb />
          Mostrar caminho
        </button>
      )}
    </main>
  )
}
