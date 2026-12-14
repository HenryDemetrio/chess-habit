import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import puzzles from '../src/puzzles.json' with { type: 'json' }
import openings from '../src/openings.json' with { type: 'json' }

const state = (p: Page) =>
  p.evaluate(() => JSON.parse(localStorage.getItem('chess-habit-v1') || '{}'))
const tap = (p: Page, t: string) => p.getByText(t, { exact: true }).first().tap()
async function move(p: Page, m: string) {
  for (const sq of [m.slice(0, 2), m.slice(2, 4)])
    await p.locator('[data-square="' + sq + '"]').tap()
  if (m.length === 5) await p.getByRole('button', { name: 'dama', exact: true }).tap()
}
async function ready(p: Page) {
  await p.goto('/')
  await expect(p.locator('.hero')).toBeVisible()
  await p.evaluate(async () => {
    await navigator.serviceWorker.ready
    await document.fonts.ready
  })
}
test('daily session, error, retry, feedback, streak, backup and offline restart', async ({
  page: p,
  context,
}, info) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await ready(p)
  await p.screenshot({ path: info.outputPath('today.png'), scale: 'css' })
  await p.locator('.primary').tap()
  const day = Object.keys((await state(p)).days)[0]
  const ids = (await state(p)).days[day].ids
  expect(ids.length).toBe(5)
  for (const [i, id] of ids.entries()) {
    const puzzle = puzzles.find((x) => x.id === id)!
    if (!i) {
      await move(p, puzzle.steps[0].alts[0].pv[0])
      await expect(p.locator('.notice')).toContainText('resposta forte')
      await p.reload()
      await p.locator('.primary').tap()
    }
    for (let j = 1; j < puzzle.moves.length; j += 2) await move(p, puzzle.moves[j])
    await expect(p.locator('article')).toContainText(puzzle.why)
    await expect(p.locator('article')).toContainText(puzzle.errors)
    await expect(p.locator('.take')).toContainText(puzzle.lesson)
    if (!i) {
      await p.locator('.variants button').first().tap()
      await p.getByLabel('Lance seguinte').tap()
      await expect(p.locator('.viewer')).toContainText('Alternativa')
      await p.locator('article>.line').tap()
      await p.getByLabel('Lance seguinte').tap()
      await expect(p.locator('.viewer')).toContainText('Solução')
    }
    await p.locator('.primary').tap()
  }
  await expect(p.locator('.hero')).toContainText('4 de 5 sem ajuda')
  await expect(p.locator('.brand button')).toHaveText('1')
  await tap(p, 'Evolução')
  const downloaded = p.waitForEvent('download')
  await tap(p, 'Exportar')
  const bytes = await readFile(await (await downloaded).path())
  const backup = JSON.parse(bytes.toString())
  expect(backup).toEqual(await state(p))
  expect(backup.stats[ids[0]].due).toBeTruthy()
  await p
    .locator('input')
    .setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(p.getByRole('status')).toContainText('inválido')
  expect(await state(p)).toEqual(backup)
  await p.evaluate(() => localStorage.clear())
  await p.reload()
  await tap(p, 'Evolução')
  p.once('dialog', (d) => d.accept())
  await p
    .locator('input')
    .setInputFiles({ name: 'ok.json', mimeType: 'application/json', buffer: bytes })
  await expect(p.getByRole('status')).toContainText('importado')
  await context.setOffline(true)
  await p.reload()
  await expect(p.locator('.hero')).toContainText('Meta batida')
  expect(await state(p)).toEqual(backup)
  await tap(p, 'Treinar')
  await tap(p, 'Garfo')
  await tap(p, 'Dica')
  await expect(p.locator('.hint')).toHaveCount(1)
  await tap(p, 'Ver solução')
  await expect(p.locator('article')).toBeVisible()
  expect(errors).toEqual([])
})
test('learn and repeat both opening lines with touch', async ({ page: p }) => {
  await ready(p)
  await tap(p, 'Aberturas')
  for (const o of openings) {
    await tap(p, o.name)
    for (const [, note] of o.line) {
      await expect(p.locator('.notice')).toContainText(note)
      await p.locator('.primary').tap()
    }
    await tap(p, 'Ver dica')
    for (let i = o.side === 'w' ? 0 : 1; i < o.line.length; i += 2) await move(p, o.line[i][0])
    await tap(p, 'Concluir')
  }
  expect((await state(p)).openings).toEqual(['italiana', 'caro'])
})
test('promotion, phone widths, local speech API call', async ({ page: p }) => {
  await p.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [],
        cancel() {},
        speak(msg: any) {
          document.title = msg.lang + ' ' + msg.text
        },
      },
    })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        text: string
        constructor(t: string) {
          this.text = t
        }
      },
    })
  })
  await ready(p)
  for (const width of [320, 375, 390, 430]) {
    await p.setViewportSize({ width, height: 740 })
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  await tap(p, 'Treinar')
  await tap(p, 'Promoção')
  const sorted = puzzles.filter((x) => x.theme === 'Promoção').sort((a, b) => a.rating - b.rating)
  for (const puz of sorted) {
    for (let i = 1; i < puz.moves.length; i += 2) await move(p, puz.moves[i])
    await tap(p, 'Ouvir')
    expect(await p.title()).toContain('pt-BR')
    if (puz.moves.some((m) => m.endsWith('q'))) return
    await p.locator('.primary').tap()
  }
  throw Error('No promotion tested')
})

test('all 60 positions through free practice, including black orientation', async ({ page: p }) => {
  test.setTimeout(150000)
  await ready(p)
  await tap(p, 'Treinar')
  for (const theme of new Set(puzzles.map((x) => x.theme))) {
    const list = puzzles.filter((x) => x.theme === theme).sort((a, b) => a.rating - b.rating)
    await tap(p, theme)
    for (const item of list) {
      const first = item.fen.split(' ')[1] === 'w' ? 'h1' : 'a8'
      await expect(p.locator('[data-square]').first()).toHaveAttribute('data-square', first)
      for (let j = 1; j < item.moves.length; j += 2) await move(p, item.moves[j])
      await expect(p.locator('article h2')).toHaveText(item.title)
      await p.locator('.primary').tap()
    }
  }
  const progress = await state(p)
  expect(Object.keys(progress.stats)).toHaveLength(60)
  expect(Object.keys(progress.days)).toHaveLength(0)
  expect(Object.values(progress.stats).every((s: any) => s.hits === 1)).toBeTruthy()
})
