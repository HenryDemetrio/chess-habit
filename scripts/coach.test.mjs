import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handle } from '../netlify/functions/professor.mjs'
import { Chess } from 'chess.js'
test('coach falls back with no key, stale data, invalid provider answer or exceeded quota', async () => {
  const memory = new Map()
  const store = {
    get: (k) => memory.get(k),
    setJSON: (k, v) => memory.set(k, v),
    set(k, v) {
      const modified = !memory.has(k)
      memory.set(k, v)
      return { modified }
    },
  }
  const env = { COACH_API_KEY: 'test' }
  let requests = 0
  const api = async () => {
    requests++
    return Response.json({
      choices: [{ message: { content: JSON.stringify({ order: [requests === 2 ? 45 : 0] }) } }],
    })
  }
  const run = (question, config = env, move = 'e2e4') =>
    handle(
      new Request('https://example.org/.netlify/functions/professor', {
        method: 'POST',
        headers: { origin: 'https://example.org', 'content-type': 'application/json' },
        body: JSON.stringify({
          question,
          fen: new Chess().fen(),
          lines: [{ score: 15, pv: [move] }],
          user: 'test',
          facts: ['Peão para e4.'],
        }),
      }),
      { ip: '127.0.0.1' },
      config,
      () => store,
      api,
    )
  assert.equal((await run('sem chave', {})).status, 204)
  assert.equal((await run('ilegal', env, 'e2e6')).status, 204)
  assert.equal((await run('primeira')).status, 200)
  assert.equal((await run('primeira')).status, 200)
  assert.equal(requests, 1)
  assert.equal((await run('inválido')).status, 204)
  for (let i = 0; i < 3; i++) assert.equal((await run('pergunta' + i)).status, 200)
  assert.equal((await run('limite')).status, 204)
  assert.equal(requests, 5)
})
