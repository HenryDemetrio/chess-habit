import { Chess } from 'chess.js'
import assert from 'node:assert/strict'
import puzzles from '../src/puzzles.json' with { type: 'json' }
import openings from '../src/openings.json' with { type: 'json' }

assert.equal(new Set(puzzles.map((p) => p.id)).size, puzzles.length)
assert.equal(new Set(puzzles.map((p) => p.fen)).size, puzzles.length)
assert.ok(puzzles.length >= 150)
let choices = 0,
  lines = 0
for (const p of puzzles) {
  assert.ok(p.title && p.why && p.errors && p.lesson)
  assert.ok(p.steps[0].alts.length >= 2)
  const b = new Chess(p.fen)
  for (const [i, move] of p.moves.entries()) {
    if (i % 2) {
      choices++
      const { best, alts } = p.steps[(i - 1) / 2]
      assert.equal(best.pv[0], move)
      for (const a of [best, ...alts]) {
        const copy = new Chess(b.fen())
        for (const m of a.pv) assert.equal(copy.move(m).lan, m)
        if (a !== best) {
          lines++
          assert.ok(a.pv.length > 1 && a.score < best.score - 100)
        }
      }
    }
    assert.equal(b.move(move).lan, move)
  }
  if ([0, 4].includes(p.group)) assert.ok(b.isCheckmate())
}
for (const o of openings) {
  const b = new Chess()
  let count = 0
  for (const [move, note] of o.line) {
    if (b.turn() === o.side) count++
    assert.ok(note)
    assert.equal(b.move(move).lan, move)
  }
  assert.equal(count, 5)
}
console.log(
  puzzles.length,
  'puzzles,',
  choices,
  'decisions,',
  lines,
  'alternatives,',
  openings.length,
  'openings OK',
)
for (const f of (await import('../src/finals.json', { with: { type: 'json' } })).default) {
  const b = new Chess(f.fen)
  assert.equal(b.move(f.move).lan, f.move)
  if (f.id !== 'coroa') assert.ok(b.isCheckmate())
  else assert.equal(b.get('c8').type, 'q')
}
