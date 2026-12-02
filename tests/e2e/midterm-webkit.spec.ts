import { devices, expect, test } from '@playwright/test'
import { midtermSuite, reach } from './midterm-suite'

/**
 * /midterm-markets in WebKit (the `iphone` project): most readers come from LinkedIn on an iPhone, in Safari. Three
 * iPhone sizes and a laptop, then the phone again without motion. WebKit here is the desktop build (playwright.config.ts),
 * so a real iPhone still checks its GPU and URL bar.
 */
for (const [width, height] of [
  [375, 667],
  [390, 844],
  [430, 932],
] as const) {
  test.describe(`webkit ${width}x${height}`, () => {
    test.use({ viewport: { width, height } })
    midtermSuite()
  })
}

test.describe('webkit 1440x900', () => {
  const { viewport, deviceScaleFactor, isMobile, hasTouch, userAgent } = devices['Desktop Safari']
  test.use({ viewport: { ...viewport, width: 1440, height: 900 }, deviceScaleFactor, isMobile, hasTouch, userAgent })
  midtermSuite()
})

test.describe('webkit 390x844, reduced motion', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  // Per page, not as a context option: with the iPhone descriptor's isMobile, this WebKit build ignores the context's
  // reducedMotion (matchMedia stayed false and the live field ran), while emulateMedia holds.
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })
  test('without motion there is no live field, only still figures', async ({ page }) => {
    await page.goto('/midterm-markets')
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true)
    await reach(page, 'swarm')
    await expect(page.locator('svg.mm-still').first()).toBeVisible()
    await expect(page.locator('canvas.mm-canvas')).toHaveCount(0)
  })
  midtermSuite()
})
