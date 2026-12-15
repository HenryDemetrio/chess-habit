import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import puzzles from '../src/puzzles.json' with { type: 'json' }
import openings from '../src/openings.json' with { type: 'json' }

const state = (p: Page) =>
  p.evaluate(() => JSON.parse(localStorage.getItem('chess-habit-v2') || '{}'))
const tap = (p: Page, t: string) => p.getByText(t, { exact: true }).first().tap()
async function move(p: Page, m: string) {
  if (await p.locator('.quiz').count()) {
    const correct = await p
      .locator('.quiz button')
      .evaluateAll((buttons) =>
        buttons.findIndex((b) =>
          /Atacar dois|Desviar a peça|Forçar uma|Levar um/.test(b.textContent || ''),
        ),
      )
    await p.locator('.quiz button').nth(correct).tap()
  }
  await expect(p.locator('.board>button').first()).toBeEnabled()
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
    const node = await p.locator('.board').elementHandle()
    const width = (await node!.boundingBox())!.width
    for (let j = 1; j < puzzle.moves.length; j += 2) await move(p, puzzle.moves[j])
    expect(await node!.evaluate((n) => n.isConnected)).toBe(true)
    expect((await node!.boundingBox())!.width).toBe(width)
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
  await expect(p.locator('.heat')).toHaveText('1')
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
  await p.locator('.quiz button').first().tap()
  await tap(p, 'Dica')
  await tap(p, 'Ver peça')
  await expect(p.locator('.hint')).toHaveCount(1)
  await tap(p, 'Ver solução')
  await expect(p.locator('article')).toBeVisible()
  expect(errors).toEqual([])
})
test('learn and repeat all opening lines with touch', async ({ page: p }) => {
  test.setTimeout(180000)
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
  expect((await state(p)).openings).toEqual(openings.map((o) => o.id))
})
test('promotion, phone widths, local speech API call', async ({ page: p }) => {
  await p.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new Error('offline'))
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

test('all positions through free practice, including black orientation', async ({ page: p }) => {
  test.setTimeout(480000)
  await ready(p)
  await tap(p, 'Treinar')
  for (const theme of new Set(puzzles.map((x) => x.theme))) {
    const list = puzzles.filter((x) => x.theme === theme).sort((a, b) => a.rating - b.rating)
    await tap(p, theme)
    const pending = new Set(list.map((x) => x.id))
    for (let turn = 0; turn < list.length; turn++) {
      const id = await p.locator('[data-puzzle]').getAttribute('data-puzzle')
      const item = list.find((x) => x.id === id)!
      expect(pending.delete(item.id)).toBe(true)
      const first = item.fen.split(' ')[1] === 'w' ? 'h1' : 'a8'
      await expect(p.locator('[data-square]').first()).toHaveAttribute('data-square', first)
      for (let j = 1; j < item.moves.length; j += 2) await move(p, item.moves[j])
      await expect(p.locator('article h2')).toHaveText(item.title)
      await p.locator('.primary').tap()
    }
  }
  const progress = await state(p)
  expect(Object.keys(progress.stats)).toHaveLength(puzzles.length)
  expect(Object.keys(progress.days)).toHaveLength(0)
  expect(Object.values(progress.stats).every((s: any) => s.hits === 1)).toBeTruthy()
})
test('preferences, reserved bottom area, basic endings, saved activity and drag', async ({
  page: p,
}) => {
  await ready(p)
  await p.getByLabel('Preferências').tap()
  await tap(p, 'Escuro')
  await tap(p, 'Madeira')
  await tap(p, 'Pronto')
  await p.reload()
  await expect(p.locator('html')).toHaveAttribute('data-mode', 'night')
  await expect(p.locator('html')).toHaveAttribute('data-board', 'Madeira')
  const bottomPadding = () => p.locator('nav').evaluate((nav) => getComputedStyle(nav).paddingBottom)
  const normalPadding = parseFloat(await bottomPadding())
  expect(normalPadding).toBeLessThanOrEqual(45)
  const gear = p.getByRole('button', { name: 'Preferências' })
  const button = (await gear.boundingBox())!
  const icon = (await gear.locator('svg').boundingBox())!
  expect(icon.x + icon.width / 2).toBeCloseTo(button.x + button.width / 2)
  expect(icon.y + icon.height / 2).toBeCloseTo(button.y + button.height / 2)
  await p.evaluate(() => {
    const overlay = document.createElement('aside')
    overlay.id = 'netlify-toolbar'
    overlay.style.cssText =
      'position:fixed;bottom:0;left:0;right:0;height:56px;background:red;z-index:9999999'
    document.body.append(overlay)
  })
  expect(parseFloat(await bottomPadding()) - normalPadding).toBe(72)
  for (const tab of ['Evolução', 'Aberturas', 'Treinar', 'Hoje', 'Finais'])
    await p.locator('nav').getByText(tab).tap()
  await tap(p, 'Seu primeiro peão')
  await move(p, 'c7c8q')
  await tap(p, 'Próximo final')
  const box = async (s: string) => {
    const r = (await p.locator('[data-square="' + s + '"]').boundingBox())!
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  }
  const a = await box('b5'),
    b = await box('b7')
  await p.mouse.move(a.x, a.y)
  await p.mouse.down()
  await p.mouse.move(b.x, b.y, { steps: 10 })
  await p.mouse.up()
  await tap(p, 'Próximo final')
  await move(p, 'h1h8')
  await tap(p, 'Concluir')
  await expect(p.locator('.heat')).toHaveText('1')
  expect((await state(p)).finals).toEqual(['coroa', 'rainha', 'torre'])
})
test('MP3 streamed by range and available offline', async ({ page: p, context }) => {
  await ready(p)
  await p.reload()
  const get = () =>
    p.evaluate(async () => {
      const r = await fetch('/voice/italiana-1.mp3', { headers: { Range: 'bytes=0-19' } })
      return [r.status, r.headers.get('Content-Type'), (await r.arrayBuffer()).byteLength]
    })
  expect(await get()).toEqual([206, 'audio/mpeg', 20])
  await context.setOffline(true)
  expect(await get()).toEqual([206, 'audio/mpeg', 20])
})
test('bot WASM, review and offline play', async ({ page: p, context }) => {
  await ready(p)
  await tap(p, 'Treinar')
  await tap(p, 'Jogar com o bot')
  await tap(p, 'Comentar lances críticos')
  await tap(p, 'Jogar agora')
  for (let i = 0; i < 3; i++) {
    await expect(p.locator('.taskLine')).toContainText('Sua vez', { timeout: 26000 })
    const own = p.locator('.board button[aria-label*="das brancas"]')
    for (const b of await own.all()) {
      await b.tap()
      if (await p.locator('.board .dot').count()) break
    }
    await p.locator('.board .dot').first().tap()
  }
  await expect(p.locator('.taskLine')).toContainText('Sua vez', { timeout: 26000 })
  p.once('dialog', (d) => d.accept())
  await tap(p, 'Encerrar e revisar')
  await expect(p.locator('.variants button')).toHaveCount(5)
  await p.locator('.variants button').first().tap()
  await expect(p.locator('.guide')).toHaveCount(1)
  await tap(p, 'Voltar ao treino')
  await context.setOffline(true)
  await tap(p, 'Jogar com o bot')
  await tap(p, 'Pretas')
  await p.getByLabel('Estrategista').tap()
  await tap(p, 'Jogar agora')
  await expect(p.locator('.taskLine')).toContainText('Sua vez', { timeout: 26000 })
})
test('professor uses a verified line, accepts a question and works without an API', async ({
  page: p,
}) => {
  await ready(p)
  await tap(p, 'Começar treino')
  await tap(p, 'Perguntar ao professor')
  await tap(p, 'Por que esse lance?')
  await expect(p.locator('.dialogue p')).toContainText('mate')
  await p
    .getByPlaceholder('Por que o peão pode comer em c6?')
    .fill('Por que o peão pode comer em c6?')
  await p.getByRole('button', { name: 'Perguntar', exact: true }).tap()
  await expect(p.locator('.dialogue p').last()).toContainText('diagonal')
  await p.getByLabel('Sair').tap()
  await tap(p, 'Aberturas')
  await tap(p, 'Italiana')
  await tap(p, 'Perguntar ao professor')
  await tap(p, 'Por que esse lance?')
  await expect(p.locator('.dialogue p')).toContainText('continuação possível', { timeout: 26000 })
})
test('download voices and engine on demand and decode a real recording offline', async ({
  page: p,
  context,
}) => {
  test.setTimeout(120000)
  await ready(p)
  await p.reload()
  await tap(p, 'Evolução')
  await p.getByText('Baixar vozes e motor', { exact: false }).tap()
  await expect(p.getByText('Áudios e motor disponíveis offline nesta versão.')).toBeVisible({
    timeout: 80000,
  })
  await context.setOffline(true)
  const duration = await p.evaluate(async () => {
    const ctx = new AudioContext()
    const audio = await ctx.decodeAudioData(await (await fetch('/voice/coroa.mp3')).arrayBuffer())
    await ctx.close()
    return audio.duration
  })
  expect(duration).toBeGreaterThan(3)
})
test('V1 in progress migrates with a copy and one exercise counts for the streak', async ({
  page: p,
}) => {
  await ready(p)
  const old = {
    version: 1,
    days: {
      '2026-12-14': {
        ids: puzzles.slice(0, 5).map((x) => x.id),
        done: [puzzles[0].id],
        missed: [],
      },
    },
    stats: { [puzzles[0].id]: { hits: 1, total: 1, last: '2026-12-14' } },
    openings: ['italiana'],
  }
  await p.evaluate((data) => localStorage.setItem('chess-habit-v1', JSON.stringify(data)), old)
  await p.reload()
  await tap(p, 'Começar treino')
  expect((await state(p)).version).toBe(2)
  expect((await state(p)).stats).toEqual(old.stats)
  expect((await state(p)).openings).toEqual(old.openings)
  expect(await p.evaluate(() => JSON.parse(localStorage.getItem('chess-habit-v1')!))).toEqual(old)
  await tap(p, 'Ver solução')
  await p.getByLabel('Sair').tap()
  await expect(p.locator('.habit')).toContainText('Dia garantido')
})
