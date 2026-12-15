// Original synthesized effects, released under CC0 1.0.
import type { Move } from 'chess.js'
let context: AudioContext | undefined
export function unlock() {
  if (document.documentElement.dataset.sound === 'off' || !window.AudioContext) return
  try {
    context ??= new AudioContext()
    if (context.state !== 'running') void context.resume().catch(() => {})
  } catch {
    /* The board also works without audio. */
  }
}
export function sound(m: Move) {
  const ctx = context
  if (!ctx || ctx.state !== 'running' || document.documentElement.dataset.sound === 'off') return
  const ring = (frequency: number, delay: number, duration: number) => {
    const t = ctx.currentTime + delay,
      wave = ctx.createOscillator(),
      volume = ctx.createGain()
    wave.type = 'sine'
    wave.frequency.setValueAtTime(frequency, t)
    wave.frequency.exponentialRampToValueAtTime(frequency * 0.68, t + duration)
    volume.gain.setValueAtTime(0.001, t)
    volume.gain.exponentialRampToValueAtTime(0.21, t + 0.003)
    volume.gain.exponentialRampToValueAtTime(0.001, t + duration)
    wave.connect(volume).connect(ctx.destination)
    wave.start(t)
    wave.stop(t + duration)
  }
  ring(m.captured ? 280 : 480, 0, 0.09)
  if (m.captured) ring(194, 0.037, 0.12)
  if (/[+#]/.test(m.san)) ring(1050, 0.09, 0.22)
}
