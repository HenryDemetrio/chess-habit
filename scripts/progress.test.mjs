import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, decode, record, schedule, offset, streak } from '../src/progress.ts'
const start = '2026-12-31',
  tomorrow = offset(start, 1)
test('twelve perfect days cycle all 60 before repeating', () => {
  let p = fresh()
  const seen = new Set()
  for (let i = 0; i < 12; i++) {
    const day = offset(start, i)
    const ids = schedule(p, day).ids
    assert.equal(new Set(ids).size, 5)
    for (const id of ids) {
      assert.ok(!seen.has(id))
      seen.add(id)
      p = record(p, day, id, true, 'solved')
    }
    assert.equal(streak(p, day), i + 1)
  }
  assert.equal(streak(p, offset(start, 12)), 12)
  assert.equal(streak(p, offset(start, 13)), 0)
  assert.deepEqual(decode(JSON.stringify(p)), p)
})
test('miss survives exit, same-day practice, year boundary and retry', () => {
  let p = fresh()
  const id = schedule(p, start).ids[0]
  p = record(p, start, id, true, 'miss')
  p = record(decode(JSON.stringify(p)), start, id, true, 'solved')
  assert.equal(p.stats[id].hits, 0)
  p = record(p, start, id, false, 'solved')
  assert.equal(p.stats[id].due, '2027-01-01')
  assert.ok(schedule(p, tomorrow).ids.includes(id))
  p = record(p, tomorrow, id, true, 'solved')
  assert.ok(!p.stats[id].due)
  assert.equal(streak(p, tomorrow), 0)
})
test('extra review slot uses a different overdue exercise', () => {
  let p = fresh()
  for (const id of ['0R8P3', '0ScDr']) p = record(p, start, id, false, 'assisted')
  const ids = schedule(p, tomorrow).ids
  assert.equal(new Set(ids).size, 5)
  assert.ok(['0R8P3', '0ScDr'].includes(ids[4]))
})
test('reject incompatible, forged and broken backups', () => {
  for (const x of [
    '{}',
    'oops',
    JSON.stringify({ ...fresh(), stats: { abc: {} } }),
    JSON.stringify({ ...fresh(), days: { '2026-02-30': {} } }),
  ])
    assert.throws(() => decode(x))
})
