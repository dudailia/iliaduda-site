import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { load } from '@/lib/midterm/load'
import { STATIC, derived, type StaticName } from '@/lib/midterm/static'
import { assertStaticData } from '@/lib/midterm/static-check'

/**
 * Fig. 1's committed client files (public/data/midterm-markets/points.json and trails.json) are exactly what the bundle
 * derives (D69). `pnpm data:midterm` runs this file with MM_WRITE=1 to rewrite them; it refuses the fixture, so a
 * synthetic derivation can never be written into public/.
 */
const write = process.env.MM_WRITE === '1'

describe('the static Fig. 1 files', () => {
  it('are derived from the real bundle', () => {
    expect(load().fixture).toBe(false)
  })

  for (const name of Object.keys(STATIC) as StaticName[]) {
    it(`${name} equals a fresh derivation`, () => {
      const want = derived(name)
      if (write) {
        mkdirSync(dirname(STATIC[name]), { recursive: true })
        writeFileSync(STATIC[name], want)
      }
      expect(readFileSync(STATIC[name], 'utf8') === want, `${STATIC[name]} is stale: run pnpm data:midterm`).toBe(true)
    })
  }

  it('lets the build through when both files are current, and fails it when one is stale or missing', () => {
    expect(() => assertStaticData()).not.toThrow()
    const root = mkdtempSync(join(tmpdir(), 'mm-static-'))
    try {
      expect(() => assertStaticData(root)).toThrow(/missing/)
      for (const name of Object.keys(STATIC) as StaticName[]) {
        mkdirSync(dirname(join(root, STATIC[name])), { recursive: true })
        writeFileSync(join(root, STATIC[name]), derived(name))
      }
      expect(() => assertStaticData(root)).not.toThrow()
      writeFileSync(join(root, STATIC['points.json']), derived('points.json').replace(/\d/, (d) => String((+d + 1) % 10)))
      expect(() => assertStaticData(root)).toThrow(/differs/)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
