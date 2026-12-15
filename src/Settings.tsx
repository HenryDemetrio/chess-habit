import { useState, useEffect } from 'react'
import { Settings2, X } from 'lucide-react'
function read() {
  try {
    return JSON.parse(localStorage.getItem('chess-habit-display') || '{}') ?? {}
  } catch {
    return {}
  }
}
export function Settings() {
  const [open, show] = useState(false)
  const [prefs, change] = useState(() => ({
    mode: 'Sistema',
    board: 'Lilás',
    sound: 'Ligado',
    ...read(),
  }))
  useEffect(() => {
    const scheme = matchMedia('(prefers-color-scheme: dark)')
    const refresh = () => {
      const root = document.documentElement
      root.dataset.mode =
        prefs.mode === 'Escuro' || (prefs.mode === 'Sistema' && scheme.matches) ? 'night' : 'day'
      root.dataset.board = prefs.board
      root.dataset.sound = prefs.sound === 'Ligado' ? 'on' : 'off'
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', root.dataset.mode === 'night' ? '#181729' : '#faf9fd')
    }
    refresh()
    try {
      localStorage.setItem('chess-habit-display', JSON.stringify(prefs))
    } catch {
      /* session only */
    }
    scheme.addEventListener('change', refresh)
    return () => scheme.removeEventListener('change', refresh)
  }, [prefs])
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') show(false)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  return (
    <>
      <button className="gear" aria-label="Preferências" onClick={() => show(true)}>
        <Settings2 />
      </button>
      {open && (
        <section className="shade" onClick={() => show(false)}>
          <section
            className="settings"
            role="dialog"
            aria-modal="true"
            aria-label="Preferências"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="between">
              <h2>Preferências</h2>
              <button aria-label="Fechar" onClick={() => show(false)}>
                <X />
              </button>
            </div>
            {Object.entries({
              mode: ['Aparência', 'Sistema', 'Claro', 'Escuro'],
              board: ['Tabuleiro', 'Lilás', 'Verde', 'Madeira', 'Azul'],
              sound: ['Som dos lances', 'Ligado', 'Desligado'],
            }).map(([k, [label, ...opts]]) => (
              <fieldset key={k}>
                <legend>{label}</legend>
                {opts.map((x) => (
                  <button
                    key={x}
                    aria-pressed={prefs[k] === x}
                    onClick={() => change({ ...prefs, [k]: x })}
                  >
                    {k === 'board' && <i data-board={x} />}
                    {x}
                  </button>
                ))}
              </fieldset>
            ))}
            <button className="primary" onClick={() => show(false)}>
              Pronto
            </button>
          </section>
        </section>
      )}
    </>
  )
}
