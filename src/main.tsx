import { Offline } from './Offline'
import { lazy, Suspense } from 'react'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  House,
  BookOpen,
  Dumbbell,
  ChartNoAxesColumn,
  Flame,
  ArrowRight,
  ChevronRight,
  Crown,
  Timer,
  Zap,
  Crosshair,
  ShieldAlert,
  Brain,
  Trophy,
  RefreshCw,
  Download,
  Upload,
  Star,
  CheckCircle2,
  Flag,
  CalendarDays,
  Sparkles,
} from 'lucide-react'
import {
  fresh,
  puzzles,
  openings,
  decode,
  byId,
  key,
  legacyKey,
  active,
  studyLine,
  target,
  localDate,
  queue,
  record,
  schedule,
  streak,
  themes,
  type Progress,
  type Opening,
} from './progress'
import { Exercise, Study, Head } from './Lesson'
import { Piece } from './Board'
import { Settings } from './Settings'
import { Final } from './Final'
import finals from './finals.json'
import { terms } from './ideas'
import './style.css'
import './theme.css'

const Bot = lazy(() => import('./Bot').then((m) => ({ default: m.Bot })))
const tabs = ['Hoje', 'Aberturas', 'Treinar', 'Evolução', 'Finais']
const icons = [House, BookOpen, Dumbbell, ChartNoAxesColumn, Crown]
const slots = ['Aquecimento', 'Melhor jogada', 'Puna o erro', 'Estratégia', 'Desafio final']
const subtitles = [
  'Mate em um lance',
  'Encontre a tática',
  'Aproveite o descuido',
  'Jogue o final',
  'Mate em dois lances',
]
const badges = [Zap, Crosshair, ShieldAlert, Brain, Trophy, RefreshCw]
type Run = { ids: string[]; i: number; daily: boolean; day: string; review: boolean }
function top() {
  window.scrollTo(0, 0)
  window.speechSynthesis?.cancel()
}
function Badge({ i }: { i: number }) {
  const Icon = badges[i % 6]
  return (
    <span className={'badge c' + (i % 6)}>
      <Icon />
    </span>
  )
}
function Mascot() {
  return (
    <div className="mascot" aria-hidden="true">
      <img src="/knight.svg" alt="" />
      <Sparkles />
      <Star />
      <Star />
    </div>
  )
}
function init() {
  try {
    const raw = localStorage.getItem(key) ?? localStorage.getItem(legacyKey)
    return { data: raw ? decode(raw) : fresh(), error: '' }
  } catch {
    return {
      data: fresh(),
      error:
        'Não consegui ler o progresso. Use Evolução para importar um backup. O armazenamento não será substituído.',
    }
  }
}

function App() {
  const [playing, playBot] = useState(false)
  const [boot] = useState(init)
  const [data, update] = useState(boot.data)
  const [warning, warn] = useState(boot.error)
  const [today, date] = useState(() => localDate())
  const [tab, go] = useState(0)
  const [run, train] = useState<Run>()
  const [ending, endgame] = useState<number>()
  const [opening, study] = useState<Opening>()
  const [offline, status] = useState('Preparando exercícios offline…')
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
      status('Modo offline indisponível neste navegador ou ambiente.')
      return
    }
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => status('Exercícios disponíveis offline.'))
      .catch(() =>
        status('Não foi possível preparar o modo offline. Reconecte e recarregue a página.'),
      )
  }, [])
  const [message, notify] = useState('')
  const session = schedule(data, today)
  const count = session.done.length
  const days = streak(data, today)
  const pending = session.ids.filter((id) => !session.done.includes(id))
  const review =
    !!data.stats[session.ids[4]]?.stage ||
    (!!data.stats[session.ids[4]]?.due && data.stats[session.ids[4]].due! <= today)
  useEffect(() => {
    const check = () => date(localDate())
    const timer = setInterval(check, 30000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  function save(p: Progress, restore = false) {
    update(p)
    if (warning === boot.error && warning && !restore) return
    try {
      localStorage.setItem(key, JSON.stringify(p))
      warn('')
    } catch {
      warn('Sem espaço para salvar. Exporte seu progresso em Evolução antes de sair.')
    }
  }
  function exit() {
    endgame(undefined)
    train(undefined)
    study(undefined)
    date(localDate())
    top()
  }
  function navigate(i: number) {
    go(i)
    notify('')
    exit()
  }
  function daily(id = pending[0]) {
    save({ ...data, days: { ...data.days, [today]: session } })
    train({ ids: [id, ...pending.filter((x) => x !== id)], i: 0, daily: true, day: today, review })
    top()
  }
  function free(theme: string) {
    const items = queue(
      data,
      today,
      puzzles.filter((p) => p.theme === theme),
    )
    train({ ids: items.map((p) => p.id), i: 0, daily: false, day: today, review: false })
    top()
  }
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'chess-habit-' + today + '.json'
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
  async function restore(file: File) {
    try {
      if (file.size > 5000000) throw Error()
      const p = decode(await file.text())
      if (
        window.confirm(
          'Substituir o progresso deste aparelho pelo backup com ' +
            Object.keys(p.days).length +
            ' dia(s) registrado(s)?',
        )
      ) {
        save(p, true)
        notify('Backup importado.')
      }
    } catch {
      notify('Backup inválido. Seu progresso foi preservado.')
    }
  }
  if (ending !== undefined)
    return (
      <Final
        index={ending}
        exit={exit}
        complete={(id) =>
          save({
            ...data,
            activity: active(data, today),
            finals: [...new Set([...data.finals, id])],
          })
        }
      />
    )
  if (playing)
    return (
      <Suspense fallback={<main>Preparando…</main>}>
        <Bot
          exit={() => {
            playBot(false)
            top()
          }}
        />
      </Suspense>
    )
  if (opening)
    return (
      <main className="lesson">
        <Study
          o={opening}
          exit={exit}
          complete={(clean) => save(studyLine(data, today, opening.id, clean))}
        />
        {warning}
      </main>
    )
  if (run) {
    const id = run.ids[run.i]
    const p = byId.get(id)!
    const current = schedule(data, run.day)
    const slot = current.ids.indexOf(id)
    const last = run.i === run.ids.length - 1
    const name = run.daily ? (slot === 4 && run.review ? 'Revisão' : slots[slot]) : p.theme
    return (
      <main className="lesson">
        <Head
          title={name}
          exit={exit}
          count={run.daily ? Math.min(5, 6 - run.ids.length + run.i) : run.i + 1}
          total={run.daily ? 5 : run.ids.length}
        />
        {warning && <p className="error">{warning}</p>}
        <Exercise
          key={id}
          p={p}
          missed={run.daily && current.missed.includes(id)}
          report={(result) => save(record(data, run.day, id, run.daily, result))}
          next={() => {
            if (last) exit()
            else {
              const ids = run.daily
                ? run.ids
                : [
                    ...run.ids.slice(0, run.i + 1),
                    ...queue(
                      data,
                      run.day,
                      run.ids.slice(run.i + 1).map((x) => byId.get(x)!),
                    ).map((item) => item.id),
                  ]
              train({ ...run, ids, i: run.i + 1 })
              top()
            }
          }}
          label={last ? (run.daily ? 'Concluir treino' : 'Concluir tema') : 'Próximo exercício'}
        />
      </main>
    )
  }
  const totals = Object.values(data.stats)
  const played = totals.reduce((n, s) => n + s.total, 0)
  const due = totals.filter((s) => s.due).length
  return (
    <main>
      <header className="brand">
        <div>
          <span className="logo">
            <Piece type="n" white />
          </span>
          Chess Habit
        </div>
        <Settings />
        <button
          className="heat"
          onClick={() => navigate(3)}
          aria-label={days + ' dias de sequência'}
        >
          <Flame />
          {days}
        </button>
      </header>
      {warning && <p className="error">{warning}</p>}
      {tab === 0 && (
        <>
          <section className="hero">
            <Mascot />
            <div className="kicker">
              <CalendarDays />
              {new Date(today + 'T12:00:00')
                .toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })
                .replaceAll('.', '')}
            </div>
            <h1>{count === 5 ? 'Meta batida!' : 'Treino de hoje'}</h1>
            <div className="time">
              <Timer />
              {count === 5
                ? 5 - session.missed.length + ' de 5 sem ajuda'
                : '5 exercícios · 5 a 10 min'}
            </div>
            <div className="meter">
              <div>
                {session.ids.map((id, i) => (
                  <i className={i < count ? 'filled' : ''} key={id} />
                ))}
              </div>
              {count}/5
            </div>
            <button className="primary" onClick={() => (count === 5 ? navigate(3) : daily())}>
              {count === 5 ? 'Ver evolução' : count ? 'Continuar treino' : 'Começar treino'}
              <ArrowRight />
            </button>
          </section>
          <p className="habit">
            {data.activity[today]
              ? '✓ Dia garantido! ' +
                (count === 5
                  ? session.missed.length
                    ? 'Amanhã revisamos ' + session.missed.length + ' com calma.'
                    : 'Tudo sem ajuda!'
                  : 'Continue se quiser.')
              : 'Um exercício já conta para a sequência.'}
          </p>
          <div className="listTitle">
            <h2>{count === 5 ? 'Treino concluído' : 'Seu treino'}</h2>
            <span>{count === 5 ? 'Até amanhã!' : 'Iniciante'}</span>
          </div>
          <section className="list">
            {session.ids.map((id, i) => {
              const done = session.done.includes(id),
                repeat = i === 4 && review
              return (
                <button
                  key={id}
                  onClick={() =>
                    done
                      ? train({ ids: [id], i: 0, day: today, daily: false, review: false })
                      : daily(id)
                  }
                >
                  <Badge i={repeat ? 5 : i} />
                  <div>
                    <b>{repeat ? 'Revisão' : slots[i]}</b>
                    <small>
                      {done
                        ? session.missed.includes(id)
                          ? 'Volta para revisão'
                          : 'Concluído · Refazer'
                        : repeat
                          ? byId.get(id)!.theme
                          : i === 4 && byId.get(id)!.group === 0
                            ? 'Mais um mate em 1'
                            : subtitles[i]}
                    </small>
                  </div>
                  {done ? <CheckCircle2 className="ok" /> : <ChevronRight />}
                </button>
              )
            })}
          </section>
        </>
      )}
      {tab === 1 && (
        <>
          <h1>Aberturas</h1>
          <p>Veja a ideia de cada lance. Depois, repita os cinco lances da sua cor no tabuleiro.</p>
          {['w', 'b'].map((c) => (
            <section className="repertoire" key={c}>
              <h2>{c === 'w' ? 'Com as brancas' : 'Com as pretas'}</h2>
              {openings
                .filter((o) => o.side === c)
                .map((o) => (
                  <button
                    key={o.id}
                    className={'opening ' + (o.side === 'b' ? 'caro' : 'italiana')}
                    onClick={() => {
                      study(o)
                      top()
                    }}
                  >
                    <span className="kicker">
                      {o.side === 'w' ? 'Brancas' : 'Pretas'}{' '}
                      {data.openings.includes(o.id) &&
                        (data.practice[o.id]?.due
                          ? data.practice[o.id].due! <= today
                            ? ' · Revisar hoje'
                            : ' · Revisar em ' +
                              data.practice[o.id].due!.slice(5).split('-').reverse().join('/')
                          : ' · Concluída')}
                    </span>
                    <h2>{o.name}</h2>
                    <p>{o.plan}</p>
                    <b>
                      {data.openings.includes(o.id) ? 'Estudar de novo' : 'Aprender'}
                      <ArrowRight />
                    </b>
                    <Piece type={o.side === 'w' ? 'b' : 'p'} white={o.side === 'w'} />
                  </button>
                ))}
            </section>
          ))}
        </>
      )}
      {tab === 4 && (
        <>
          <h1>Finais básicos</h1>
          <p>Comece com três peças. Você joga de brancas, um lance por vez.</p>
          <section className="list">
            {finals.map((f, i) => (
              <button
                key={f.id}
                onClick={() => {
                  endgame(i)
                  top()
                }}
              >
                <Badge i={i} />
                <div>
                  <b>{f.name}</b>
                  <small>{f.plan}</small>
                </div>
                {data.finals.includes(f.id) ? <CheckCircle2 className="ok" /> : <ChevronRight />}
              </button>
            ))}
          </section>
          <div className="listTitle">
            <h2>Posições de partidas</h2>
          </div>
          <section className="list">
            {['Promoção', 'Finais de peões'].map((t, i) => (
              <button key={t} onClick={() => free(t)}>
                <Badge i={i + 3} />
                <div>
                  <b>{t}</b>
                  <small>{i ? 'Desafio · rei e peões' : 'Avance até a última casa'}</small>
                </div>
                <ChevronRight />
              </button>
            ))}
          </section>
        </>
      )}
      {tab === 2 && (
        <>
          <h1>Treinar</h1>
          <button
            className="opening botCard"
            onClick={() => {
              playBot(true)
              top()
            }}
          >
            <span className="kicker">5 níveis · Sem relógio</span>
            <h2>Jogar com o bot</h2>
            <p>Uma partida com revisão de lances.</p>
            <Piece type="r" white={false} />
          </button>
          <p>Escolha um tema. Resolva no seu ritmo, sem mexer na meta do dia.</p>
          <section className="list">
            {themes.map((t, i) => {
              const set = puzzles.filter((p) => p.theme === t)
              return (
                <button key={t} onClick={() => free(t)}>
                  <Badge i={i} />
                  <div>
                    <b>{t}</b>
                    <small>
                      {terms[t]}
                      <br />
                      {set.length} exercícios ·{' '}
                      {target(data, t) < 600
                        ? 'Fundamentos'
                        : target(data, t) < 850
                          ? 'Prática'
                          : 'Desafio'}
                    </small>
                  </div>
                  <ChevronRight />
                </button>
              )
            })}
          </section>
        </>
      )}
      {tab === 3 && (
        <>
          <h1>Evolução</h1>
          <div className="numbers">
            {(
              [
                [days, 'Dias seguidos', Flame],
                [played, 'Resolvidos', Flag],
                [due, 'Para revisar', RefreshCw],
              ] as const
            ).map(([n, text, Icon]) => (
              <div key={String(text)}>
                <Icon />
                <b>{String(n)}</b>
                {String(text)}
              </div>
            ))}
          </div>
          <p>
            Um exercício ou uma linha repetida já conta para o dia. Erros e dicas entram na revisão
            a partir de amanhã.
          </p>
          <h2>Acertos por tema</h2>
          <p>Conta como acerto resolver sem ajuda nem erro.</p>
          <section className="stats">
            {themes.map((t) => {
              const set = puzzles.filter((p) => p.theme === t).map((p) => data.stats[p.id])
              const hits = set.reduce((n, s) => n + (s?.hits || 0), 0)
              const total = set.reduce((n, s) => n + (s?.total || 0), 0)
              return (
                <div key={t}>
                  <div className="between">
                    {t}
                    <span>
                      {hits}/{total}
                      {total ? ' · ' + Math.round((hits * 100) / total) + '%' : ''}
                    </span>
                  </div>
                  <div className="bar">
                    <i style={{ width: (total ? (hits * 100) / total : 0) + '%' }} />
                  </div>
                </div>
              )
            })}
          </section>
          <h2>Seu progresso</h2>
          <p>
            Os dados ficam neste aparelho. Exporte uma cópia antes de trocar de celular ou limpar os
            dados.
          </p>
          <div className="pair">
            <button className="secondary" onClick={download}>
              <Download />
              Exportar
            </button>
            <label className="secondary">
              <Upload />
              Importar
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) restore(file)
                  e.target.value = ''
                }}
              />
            </label>
          </div>
          <p role="status">{message}</p>
          <p className="foot">{offline}</p>
          <Offline />
        </>
      )}
      <nav>
        {[0, 1, 4, 2, 3].map((i) => {
          const t = tabs[i]
          const Icon = icons[i]
          return (
            <button
              key={t}
              aria-current={tab === i ? 'page' : undefined}
              onClick={() => navigate(i)}
            >
              <Icon />
              {t}
            </button>
          )
        })}
      </nav>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
