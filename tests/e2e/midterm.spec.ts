import { test } from '@playwright/test'
import { midtermSuite } from './midterm-suite'

/** /midterm-markets in Chromium: at the project's size (desktop 1440x900, phone 360x780), then at three iPhones' sizes. */
midtermSuite()

for (const [width, height] of [
  [375, 667],
  [390, 844],
  [430, 932],
] as const) {
  test.describe(`at ${width}x${height}`, () => {
    test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile', 'phone sizes run once, in the phone project'))
    test.use({ viewport: { width, height } })
    midtermSuite()
  })
}
