import { useState, useEffect, useRef } from 'react'
import { Square, Volume2 } from 'lucide-react'
export function Listen({ text, clip }: { text: string; clip?: string }) {
  const [status, set] = useState('')
  const audio = useRef<HTMLAudioElement | null>(null)
  const token = useRef(0)
  function stop() {
    token.current++
    audio.current?.pause()
    audio.current = null
    window.speechSynthesis?.cancel()
  }
  useEffect(() => {
    set('')
    window.speechSynthesis?.getVoices()
    return stop
  }, [text, clip])
  function speak() {
    stop()
    if (status === 'Parar') return set('Ouvir de novo')
    const id = token.current
    const done = () => {
      if (id === token.current) set('Ouvir de novo')
    }
    function local() {
      if (id !== token.current) return
      const synth = window.speechSynthesis
      if (!synth || !window.SpeechSynthesisUtterance) return set('Sem voz')
      const speech = new SpeechSynthesisUtterance(text.replace(/\b([a-h])([1-8])\b/g, '$1 $2'))
      const score = (v: SpeechSynthesisVoice) =>
        (/^pt[-_]br/i.test(v.lang) ? 8 : 0) +
        (v.localService ? 4 : 0) +
        (/premium|enhanced|melhorada|luciana|francisca/i.test(v.name) ? 2 : 0)
      const voice = synth
        .getVoices()
        .filter((v) => /^pt/i.test(v.lang))
        .sort((a, b) => score(b) - score(a))[0]
      if (voice) speech.voice = voice
      speech.lang = voice?.lang || 'pt-BR'
      speech.rate = 0.94
      speech.onend = done
      speech.onerror = () => {
        if (id === token.current) set('Voz local')
      }
      synth.speak(speech)
    }
    set('Parar')
    if (!clip || status === 'Voz local') return local()
    const file = new Audio('/voice/' + clip + '.mp3')
    audio.current = file
    file.onended = done
    file.play().catch(local)
  }
  return (
    <button className="listen" onClick={speak}>
      {status === 'Parar' ? <Square /> : <Volume2 />}
      {status || 'Ouvir'}
    </button>
  )
}
