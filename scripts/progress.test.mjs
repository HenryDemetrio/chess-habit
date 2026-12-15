import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, decode, record, schedule, offset, streak } from '../src/progress.ts'
const start = '2026-12-31',
  tomorrow = offset(start, 1)
test('perfect days rotate exercises and count the streak', () => {
  let p = fresh()
  const seen = new Set()
  for (let i = 0; i < 8; i++) {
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
  assert.equal(streak(p, offset(start, 8)), 8)
  assert.equal(streak(p, offset(start, 9)), 0)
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
  assert.equal(p.stats[id].due, offset(tomorrow, 3))
  assert.equal(streak(p, tomorrow), 2)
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

test('V1 history, assisted reviews and daily IDs survive migration', () => {
  const ids = schedule(fresh(), start).ids
  const previous = {
    version: 1,
    days: { [start]: { ids, done: [ids[0]], missed: [ids[0]] } },
    stats: { [ids[0]]: { hits: 0, total: 1, last: start, due: tomorrow } },
    openings: ['caro'],
  }
  const p = decode(JSON.stringify(previous))
  assert.equal(p.version, 2)
  assert.equal(streak(p, start), 1)
  assert.deepEqual(p.stats, previous.stats)
  assert.deepEqual(p.openings, previous.openings)
  assert.deepEqual(schedule(p, start), previous.days[start])
  assert.deepEqual(decode(JSON.stringify(p)), p)
})
test('independent per-theme targets rise and fall, free training counts', () => {
  const id = schedule(fresh(), start).ids[0]
  let p = record(fresh(), start, id, false, 'solved')
  assert.equal(streak(p, start), 1)
  assert.equal(p.targets['Mate em 1'], 465)
  p = record(p, start, id, false, 'assisted')
  assert.equal(p.targets['Mate em 1'], 400)
  assert.equal(p.targets.Garfo, undefined)
  for (const gap of [3, 7, 14, 0]) {
    const day = p.stats[id].due
    p = record(p, day, id, false, 'solved')
    assert.equal(p.stats[id].due, gap ? offset(day, gap) : undefined)
  }
})
test('opening review intervals and assistance restart', async () => {
  const { studyLine } = await import('../src/progress.ts')
  let p = studyLine(fresh(), start, 'italiana', true)
  assert.equal(p.practice.italiana.due, tomorrow)
  assert.equal(streak(p, start), 1)
  p = studyLine(p, tomorrow, 'italiana', true)
  assert.equal(p.practice.italiana.due, offset(tomorrow, 3))
  p = studyLine(p, offset(tomorrow, 3), 'italiana', false)
  assert.equal(p.practice.italiana.due, offset(tomorrow, 4))
  assert.deepEqual(decode(JSON.stringify(p)), p)
})
