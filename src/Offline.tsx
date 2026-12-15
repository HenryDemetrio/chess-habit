import { useState } from 'react'
import { Download } from 'lucide-react'
import { puzzles, openings } from './progress'
import finals from './finals.json'
export function Offline() {
  const [progress, update] = useState('')
  const [loading, wait] = useState(false)
  async function download() {
    if (!navigator.serviceWorker?.controller)
      return update('Abra o app com internet e recarregue antes de baixar.')
    const ids = [...puzzles, ...finals]
      .map((p) => p.id)
      .concat(openings.flatMap((o) => o.line.map((_, i) => o.id + '-' + (i + 1))))
    const urls = [
      ...ids.map((x) => '/voice/' + x + '.mp3'),
      '/engine/stockfish-19-lite-single.js',
      '/engine/stockfish-19-lite-single.wasm',
    ]
    wait(true)
    try {
      for (let i = 0; i < urls.length; i += 4) {
        update('Baixando ' + i + ' de ' + urls.length + '…')
        await Promise.all(
          urls.slice(i, i + 4).map(async (url) => {
            const r = await fetch(url)
            if (!r.ok || !(await caches.match(url, { ignoreVary: true }))) throw new Error()
          }),
        )
      }
      update('Áudios e motor disponíveis offline nesta versão.')
    } catch {
      update('Download incompleto. Confira a conexão e o espaço livre e tente de novo.')
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <button className="secondary full" onClick={download} disabled={loading}>
        <Download />
        Baixar vozes e motor · 13 MB
      </button>
      <p className="foot">
        {progress ||
          'Opcional para usar tudo offline. Você pode baixar de novo após uma atualização.'}
      </p>
    </>
  )
}
