import puzzles from './puzzles.json' with { type: 'json' }
import openings from './openings.json' with { type: 'json' }

export type Puzzle = (typeof puzzles)[number]
export type Opening = (typeof openings)[number]
export const byId = new Map(puzzles.map((p) => [p.id, p]))
export const themes = [...new Set(puzzles.map((p) => p.theme))]
export const key = 'chess-habit-v1'
type Day = { ids: string[]; done: string[]; missed: string[] }
type Stats = { hits: number; total: number; last: string; due?: string }
export type Progress = {
  version: 1
  days: Record<string, Day>
  stats: Record<string, Stats>
  openings: string[]
}
export const fresh = (): Progress => ({ version: 1, days: {}, stats: {}, openings: [] })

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

export function queue(data: Progress, day: string, choices: Puzzle[]) {
  const priority = (p: Puzzle) => {
    const stat = data.stats[p.id]
    if (stat?.due && stat.due <= day) return '0' + stat.due
    if (!stat?.last) return '1'
    return '2' + stat.last
  }
  return choices
    .slice()
    .sort((a, b) => priority(a).localeCompare(priority(b)) || a.rating - b.rating)
}

export function schedule(data: Progress, day: string): Day {
  if (data.days[day]) return data.days[day]
  const sorted = queue(data, day, puzzles)
  const ids = [0, 1, 2, 3].map((g) => sorted.find((p) => p.group === g)!.id)
  const extra = sorted.find((p) => !ids.includes(p.id) && (data.stats[p.id]?.due || '9999') <= day)
  ids.push((extra || sorted.find((p) => p.group === 4)!).id)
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
    stats.due = offset(day, 1)
    if (daily) missed.add(id)
  }
  if (result !== 'miss') {
    if (result === 'solved' && !(daily && missed.has(id))) {
      stats.hits++
      if (stats.due && stats.due <= day) delete stats.due
    }
    stats.total++
    stats.last = day
    if (daily) done.push(id)
  }
  return {
    ...data,
    stats: { ...data.stats, [id]: stats },
    days: daily ? { ...data.days, [day]: { ...session, done, missed: [...missed] } } : data.days,
  }
}

export function streak(data: Progress, today: string) {
  let day = data.days[today]?.done.length === 5 ? today : offset(today, -1)
  let count = 0
  while (data.days[day]?.done.length === 5) {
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
    p?.version !== 1 ||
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
  return p
}
