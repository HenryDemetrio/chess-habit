import puzzles from './puzzles.json' with { type: 'json' }
import openings from './openings.json' with { type: 'json' }

export type Puzzle = (typeof puzzles)[number]
export type Opening = (typeof openings)[number]
export const byId = new Map(puzzles.map((p) => [p.id, p]))
export const themes = [...new Set(puzzles.map((p) => p.theme))]
export const legacyKey = 'chess-habit-v1'
export const key = 'chess-habit-v2'
type Day = { ids: string[]; done: string[]; missed: string[] }
type Review = { due?: string; stage?: number }
type Stats = Review & { hits: number; total: number; last: string }
export type Progress = {
  version: 2
  activity: Record<string, number>
  targets: Record<string, number>
  finals: string[]
  practice: Record<string, Review>
  days: Record<string, Day>
  stats: Record<string, Stats>
  openings: string[]
}
export const fresh = (): Progress => ({
  version: 2,
  activity: {},
  targets: {},
  finals: [],
  practice: {},
  days: {},
  stats: {},
  openings: [],
})

export function localDate(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
export function offset(day: string, n: number) {
  const date = new Date(day + 'T12:00:00')
  date.setDate(date.getDate() + n)
  return localDate(date)
}

export function target(data: Progress, theme: string) {
  return data.targets[theme] ?? 400
}
function spaced(previous: Review, day: string, clean: boolean): Review {
  if (!clean) return { due: offset(day, 1), stage: 0 }
  if (previous.due && previous.due > day) return previous
  const stage = Math.min(4, (previous.stage ?? -1) + 1)
  return stage === 4 ? { stage } : { stage, due: offset(day, [1, 3, 7, 14][stage]) }
}
export function active(data: Progress, day: string) {
  return { ...data.activity, [day]: (data.activity[day] || 0) + 1 }
}
export function studyLine(data: Progress, day: string, id: string, clean: boolean): Progress {
  const next = spaced(data.practice[id] || {}, day, clean)
  return {
    ...data,
    activity: active(data, day),
    openings: [...new Set([...data.openings, id])],
    practice: { ...data.practice, [id]: next },
  }
}
export function queue(data: Progress, day: string, choices: Puzzle[]) {
  const priority = (p: Puzzle) => {
    const stat = data.stats[p.id]
    if (stat?.due && stat.due <= day) return '0' + stat.due
    if (!stat?.last && !stat?.due) return '1'
    return '2' + (stat?.last || day)
  }
  const distance = (p: Puzzle) => Math.abs(p.rating - target(data, p.theme))
  return choices
    .slice()
    .sort(
      (a, b) =>
        priority(a).localeCompare(priority(b)) || distance(a) - distance(b) || a.rating - b.rating,
    )
}
export function schedule(data: Progress, day: string): Day {
  if (data.days[day]) return data.days[day]
  const sorted = queue(data, day, puzzles)
  const due = (p: Puzzle) => (data.stats[p.id]?.due || '9999') <= day
  const early = Object.values(data.stats).reduce((n, s) => n + s.hits, 0) < 10
  const ids: string[] = []
  for (const g of [0, 1, 2, 3]) {
    const candidates = sorted.filter((p) => p.group === g)
    const choice =
      candidates.find(due) ??
      (early
        ? candidates.find((p) => (g === 3 ? p.theme === 'Promoção' : p.moves.length <= 4))
        : undefined) ??
      candidates[0]
    ids.push(choice.id)
  }
  const extra = sorted.find((p) => !ids.includes(p.id) && due(p))
  ids.push((extra ?? sorted.find((p) => !ids.includes(p.id) && p.group === (early ? 0 : 4))!).id)
  return { ids, done: [], missed: [] }
}
export function record(
  data: Progress,
  day: string,
  id: string,
  daily: boolean,
  result: 'miss' | 'solved' | 'assisted',
): Progress {
  const session = schedule(data, day)
  if (daily && session.done.includes(id)) return data
  const stats = { ...(data.stats[id] || { hits: 0, total: 0, last: '' }) }
  const missed = new Set(session.missed)
  const done = [...session.done]
  if (result !== 'solved') {
    Object.assign(stats, spaced(stats, day, false))
    if (daily) missed.add(id)
  }
  if (result !== 'miss') {
    if (result === 'solved' && !(daily && missed.has(id))) {
      stats.hits++
      if (stats.due && stats.due <= day) {
        const next = spaced(stats, day, true)
        delete stats.due
        Object.assign(stats, next)
      }
    }
    stats.total++
    stats.last = day
    if (daily) done.push(id)
  }
  const theme = byId.get(id)!.theme
  const clean = result === 'solved' && !(daily && missed.has(id))
  const level = Math.min(1200, Math.max(400, target(data, theme) + (clean ? 65 : -115)))
  return {
    ...data,
    activity: result === 'miss' ? data.activity : active(data, day),
    targets: result === 'miss' ? data.targets : { ...data.targets, [theme]: level },
    stats: { ...data.stats, [id]: stats },
    days: daily ? { ...data.days, [day]: { ...session, done, missed: [...missed] } } : data.days,
  }
}

export function streak(data: Progress, today: string) {
  let day = data.activity[today] ? today : offset(today, -1)
  let count = 0
  while (data.activity[day]) {
    count++
    day = offset(day, -1)
  }
  return count
}

const dateOK = (s: string) =>
  typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && offset(s, 0) === s
const listOK = (ids: string[], allowed: string[]) =>
  Array.isArray(ids) && new Set(ids).size === ids.length && ids.every((id) => allowed.includes(id))
const dictionary = (x: unknown) => !!x && typeof x === 'object' && !Array.isArray(x)
export function decode(raw: string): Progress {
  const p: Progress = JSON.parse(raw)
  if (
    ![1, 2].includes(p?.version) ||
    !dictionary(p.days) ||
    !dictionary(p.stats) ||
    !listOK(
      p.openings,
      openings.map((o) => o.id),
    )
  )
    throw Error()
  for (const [day, d] of Object.entries(p.days)) {
    if (
      !dateOK(day) ||
      !listOK(d.ids, [...byId.keys()]) ||
      d.ids.length !== 5 ||
      !listOK(d.done, d.ids) ||
      !listOK(d.missed, d.ids)
    )
      throw Error()
  }
  for (const [id, s] of Object.entries(p.stats)) {
    if (
      !byId.has(id) ||
      ![s.total, s.hits].every((x) => Number.isSafeInteger(x) && x >= 0) ||
      s.hits > s.total ||
      (s.total === 0 ? s.last !== '' : !dateOK(s.last)) ||
      (s.due !== undefined && !dateOK(s.due))
    )
      throw Error()
  }
  if (Number(p.version) === 1) {
    const activity: Record<string, number> = {}
    for (const [day, d] of Object.entries(p.days)) if (d.done.length) activity[day] = d.done.length
    for (const stat of Object.values(p.stats)) if (stat.last) activity[stat.last] ||= 1
    return { ...fresh(), days: p.days, stats: p.stats, openings: p.openings, activity }
  }
  if (
    !listOK(p.finals, ['coroa', 'rainha', 'torre']) ||
    !dictionary(p.activity) ||
    !dictionary(p.targets) ||
    !dictionary(p.practice)
  )
    throw Error()
  for (const [day, n] of Object.entries(p.activity))
    if (!dateOK(day) || !Number.isSafeInteger(n) || n < 1) throw Error()
  for (const [t, n] of Object.entries(p.targets))
    if (!themes.includes(t) || !Number.isInteger(n) || n < 400 || n > 1200) throw Error()
  for (const id of Object.keys(p.practice)) if (!p.openings.includes(id)) throw Error()
  for (const r of [...Object.values(p.practice), ...Object.values(p.stats)]) {
    if (
      !dictionary(r) ||
      (r.due !== undefined && !dateOK(r.due)) ||
      (r.stage !== undefined && (!Number.isInteger(r.stage) || r.stage < 0 || r.stage > 4))
    )
      throw Error()
  }
  return p
}
export { puzzles, openings }
