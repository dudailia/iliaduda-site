import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { preregText } from '../../content/midterm-markets-prereg'

/**
 * /midterm-markets in a browser: the gates that only a rendered page can show (STORYBOARD, Gates), and the story's
 * states reached by scrolling, with no console error on the way. One suite, run by midterm.spec.ts in Chromium (the
 * desktop and phone projects, plus three iPhone sizes) and by midterm-webkit.spec.ts in WebKit, where most readers
 * arriving from LinkedIn on an iPhone will open it.
 */

const bundle = JSON.parse(readFileSync('public/data/midterm-markets.json', 'utf8')) as {
  meta: { counts: { races: number } }
  races: { label: string; favorite_won_t0: boolean | null; favorite_p_t0: number | null }[]
  headline: { accuracy_all: { n: number }; accuracy_contested: { n: number } }
  calibration: { t0: { all: { n: number }[] } }
  liquidity: { n: number }[]
  verdicts: Record<string, string>
}
const STATES = ['numeral', 'swarm', 'contested', 'stacks', 'calibration', 'time', 'liquidity'] as const

/** Scroll so a step's top sits just past the story's reading line, as a reader would. */
export async function reach(page: Page, state: string) {
  await page.evaluate((s) => {
    const el = document.querySelector<HTMLElement>(`[data-step="${s}"]`)!
    const top = el.getBoundingClientRect().top + scrollY
    const stage = document.querySelector('.mm-stage')!.getBoundingClientRect()
    const line = innerWidth >= 1024 ? innerHeight * 0.6 : stage.height + (innerHeight - stage.height) * 0.5
    scrollTo(0, top - line + 30)
  }, state)
  await expect(page.locator('figure#field')).toHaveAttribute('data-state', state)
}

function watchConsole(page: Page) {
  const errors: string[] = []
  page.on('console', (m) => {
    // Errors and warnings alike, but ANGLE's own driver notes ("GL Driver Message … GPU stall due to ReadPixels"), which
    // headless Chromium logs when its compositor reads a WebGL buffer back: the page never reads pixels.
    if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GL Driver Message')) errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  return errors
}

/** Every check, at whatever viewport, engine and motion setting the calling spec has set. */
export function midtermSuite() {
  test('every state is reached by scrolling, and rests exactly on its data (Gate 3)', async ({ page }) => {
    const errors = watchConsole(page)
    await page.goto('/midterm-markets?debug=1')
    // Without motion there is no live field, only the still figures (Gate 5 below checks them).
    test.skip(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), 'no live field without motion')
    await expect.poll(() => page.evaluate(() => (window as unknown as { __mm?: { live: boolean } }).__mm?.live ?? false), { timeout: 15_000 }).toBe(true)
    for (const s of STATES.slice(1)) {
      await reach(page, s)
      // Settled: every drawn point within half a pixel of its layout target.
      await expect.poll(() => page.evaluate(() => (window as unknown as { __mm: { settled: boolean } }).__mm.settled), { timeout: 8_000 }).toBe(true)
      const err = await page.evaluate(() => (window as unknown as { __mm: { restError(): number } }).__mm.restError())
      expect(err, `${s} rests ${err}px from its data`).toBeLessThanOrEqual(0.5)
    }
    expect(errors).toEqual([])
  })

  test('every digit on the page comes from the bundle (Gate 2)', async ({ page }) => {
    await page.goto('/midterm-markets')
    const stray = await page.evaluate(() => {
      const allowed = [/\b20\d\d\b/g, /T[−-]\d+/g, /\bH[1-4]\b/g, /Fig\.\s?\d/g, /\b24-hour\b/g]
      const root = document.querySelector('article[data-paper="midterm-markets"]')!
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      const out: string[] = []
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement!
        if (el.closest('[data-num], [data-quoted], .sr-only, script, style, svg')) continue
        let t = n.textContent ?? ''
        for (const re of allowed) t = t.replace(re, '')
        if (/\d/.test(t)) out.push((n.textContent ?? '').trim().slice(0, 80))
      }
      return out
    })
    expect(stray).toEqual([])
  })

  test('no colour on the page is red, blue or purple, by day and by night (Gate 4)', async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto('/midterm-markets')
      const bad = await page.evaluate(() => {
        const props = ['color', 'background-color', 'border-top-color', 'border-left-color', 'outline-color', 'fill', 'stroke']
        const parse = (v: string) => /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(v)
        const hue = (r: number, g: number, b: number) => {
          const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
          const [R, G, B] = [lin(r), lin(g), lin(b)]
          const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
          const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
          const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
          const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
          const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
          return [Math.hypot(A, Bb), ((Math.atan2(Bb, A) * 180) / Math.PI + 360) % 360] as const
        }
        const out: string[] = []
        const els = [document.documentElement, ...document.querySelectorAll('*')]
        for (const el of els) {
          const cs = getComputedStyle(el)
          for (const p of props) {
            const m = parse(cs.getPropertyValue(p))
            if (!m || m[4] === '0') continue
            const [C, h] = hue(+m[1]!, +m[2]!, +m[3]!)
            if (C >= 0.02 && (h < 45 || h >= 215)) out.push(`${el.tagName}.${el.getAttribute('class') ?? ''} ${p} ${m[0]}`)
          }
        }
        // The selection's colour, and the canvas' data hue.
        const sel = getComputedStyle(document.documentElement).getPropertyValue('--color-indigo-wash').trim()
        const mkt = getComputedStyle(document.documentElement).getPropertyValue('--color-market').trim()
        for (const v of [sel, mkt]) {
          const n = Number.parseInt(v.slice(1), 16)
          const [C, h] = hue((n >> 16) & 255, (n >> 8) & 255, n & 255)
          if (C >= 0.02 && (h < 45 || h >= 215)) out.push(`token ${v}`)
        }
        return out.slice(0, 10)
      })
      expect(bad, scheme).toEqual([])
    }
  })

  test('without motion, the still figures draw exactly the bundle’s counts (Gate 5)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/midterm-markets')
    await reach(page, 'swarm')
    // Every race, the one with no single favourite included (it is drawn; accuracy leaves it out).
    await expect(page.locator('svg.mm-still:not(.mm-still-under)')).toHaveAttribute('data-races', String(bundle.meta.counts.races))
    await reach(page, 'contested')
    // The contested races at full strength and the in-between ones faint: every non-safe race is drawn.
    const contested = Number(await page.locator('svg.mm-still:not(.mm-still-under)').getAttribute('data-races'))
    expect(contested).toBeGreaterThanOrEqual(bundle.headline.accuracy_contested.n)
    await reach(page, 'calibration')
    await expect(page.locator('svg.mm-still:not(.mm-still-under)')).toHaveAttribute('data-contracts', String(bundle.calibration.t0.all.reduce((a, b) => a + b.n, 0)))
    await reach(page, 'liquidity')
    await expect(page.locator('svg.mm-still:not(.mm-still-under)')).toHaveAttribute('data-contracts', String(bundle.liquidity.reduce((a, b) => a + b.n, 0)))
    await expect(page.locator('canvas.mm-canvas')).toHaveCount(0)
  })

  test('only the outcomes the bundle names are reached', async ({ page }) => {
    await page.goto('/midterm-markets')
    const norm = (v: string) => (v.startsWith('inconclusive') ? 'inconclusive' : v.replace(/[^a-z]+/g, '_'))
    for (const h of ['h1', 'h2', 'h3']) {
      const hyp = page.locator(`[data-hypothesis="${h}"]`)
      await expect(hyp).toHaveAttribute('data-reached', norm(bundle.verdicts[h]!))
      await expect(hyp.locator('[data-state="reached"]')).toHaveCount(1)
    }
    await expect(page.locator('[data-hypothesis="h4"]')).toHaveCount(0)
  })

  test('the explorer finds a race by its state’s name, from the keyboard', async ({ page }) => {
    const errors = watchConsole(page)
    await page.goto('/midterm-markets')
    await page.locator('#explorer').scrollIntoViewIfNeeded()
    const box = page.getByRole('combobox')
    await box.focus()
    await page.keyboard.type('ohio senate')
    await expect(page.getByRole('option').first()).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(box).toHaveValue('OH Senate')
    await expect(page.locator('.mm-chart')).toContainText('OH Senate')
    expect(errors).toEqual([])
  })

  test('“Favourite lost” lists every upset, the dearest favourite first, and opens on it', async ({ page }) => {
    const errors = watchConsole(page)
    const lost = bundle.races.filter((r) => r.favorite_won_t0 === false).sort((a, b) => b.favorite_p_t0! - a.favorite_p_t0!)
    await page.goto('/midterm-markets')
    await page.locator('#explorer').scrollIntoViewIfNeeded()
    const toggle = page.getByRole('button', { name: /Favourite lost/ })
    await expect(toggle).toBeEnabled()
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await expect(toggle).toContainText(String(lost.length))
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.mm-chart')).toContainText(lost[0]!.label)
    // Only the upsets stay on the map at full strength (the chosen one and the quiet rest of them).
    await expect(page.locator('.mm-map circle:not(.mm-gone)')).toHaveCount(lost.length)
    await page.getByRole('combobox').focus()
    const options = page.getByRole('option')
    await expect(options).toHaveCount(lost.length)
    await expect(options.first()).toContainText(lost[0]!.label)
    await expect(options.first()).toContainText(`${Math.round(lost[0]!.favorite_p_t0! * 100)}¢`)
    // Typing narrows within the upsets.
    await page.keyboard.type('NC-06')
    await expect(options).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect(page.locator('.mm-chart')).toContainText('NC-06 House')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('.mm-map .mm-gone')).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('every post-hoc number sits beside the post-hoc label', async ({ page }) => {
    await page.goto('/midterm-markets')
    const loose = await page.evaluate(() =>
      [...document.querySelectorAll('[data-num^="post_hoc."]')]
        .filter((n) => !n.closest('[data-post-hoc]')?.querySelector('.mm-posthoc')?.textContent?.includes('post-hoc'))
        .map((n) => n.getAttribute('data-num')),
    )
    expect(loose).toEqual([])
    expect(await page.locator('[data-num^="post_hoc."]').count()).toBeGreaterThan(0)
  })

  test('the served page names no employer, carries the data credit, and quotes the README', async ({ page, request }) => {
    const html = await (await request.get('/midterm-markets')).text()
    // The owner's rule for this paper: nothing on it, visible or not, names or describes the author's employer.
    expect(html).not.toMatch(/glacier|proprietary|trading firm|options firm/i)
    // Published: indexed, and its link card complete.
    expect(html).not.toMatch(/<meta name="robots" content="[^"]*noindex/)
    for (const p of ['og:title', 'og:description', 'og:image', 'og:url']) expect(html, p).toMatch(new RegExp(`<meta property="${p}" content="[^"]+"`))
    expect(html).toMatch(/<meta name="twitter:card" content="summary_large_image"/)
    await page.goto('/midterm-markets')
    const credit = page.locator('figure#field').getByRole('link', { name: 'Polymarket public API' })
    await expect(credit).toHaveAttribute('href', 'https://docs.polymarket.com')
    const quote = (await page.locator('[data-quoted="prereg"]').innerText()).replace(/\s+/g, ' ').trim()
    expect(quote).toBe(preregText())
  })
}
