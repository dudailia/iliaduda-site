import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { binCounts, counts, points, thirds, type RaceSeries } from '../lib/midterm/derive'
import { columnsState, contestedState, liquidityState, size, swarmState } from '../lib/midterm/layout'
import type { Bundle } from '../lib/midterm/types'
import { validate } from '../lib/midterm/validate'

/**
 * The page never draws a number it cannot reproduce from its own points. For the real bundle and the fixture alike,
 * every count Fig. 1 draws is checked against the bundle's own: races scored, favourites that won, contested races,
 * each calibration bin's n and hit rate, and the liquidity terciles. A drawn picture that disagreed with the printed
 * number would fail here, not in front of a reader.
 */

const sources = [
  ['real', 'public/data/midterm-markets.json', 'public/data/midterm-markets-series.json'],
  ['fixture', 'tests/fixtures/midterm-markets/bundle.json', 'tests/fixtures/midterm-markets/series.json'],
] as const

for (const [name, bundleFile, seriesFile] of sources) {
  describe.runIf(existsSync(bundleFile))(`${name} bundle: the points reproduce the bundle`, () => {
    const b: Bundle = validate(JSON.parse(readFileSync(bundleFile, 'utf8')))
    const series = (JSON.parse(readFileSync(seriesFile, 'utf8')) as { series: Record<string, RaceSeries> }).series
    const pts = points(b, series)
    const c = counts(pts)
    const h = b.headline

    it('scores the races the headline counts, and the favourites that won', () => {
      expect(c.scored).toBe(h.accuracy_all.n)
      expect(c.favWon).toBe(Math.round(h.accuracy_all.value * h.accuracy_all.n))
      expect(c.contested).toBe(h.accuracy_contested.n)
      expect(c.contestedFavWon).toBe(Math.round(h.accuracy_contested.value * h.accuracy_contested.n))
    })

    it('finds the safe races share_safe counts', () => {
      const want = Math.round(h.share_safe.value * h.share_safe.n)
      const exact = b.races.some((r) => (r as { favorite_p_t0?: number }).favorite_p_t0 != null)
      // Until the bundle carries races[].favorite_p_t0, safe versus between is derived (lib/midterm/derive.ts) and may
      // miss a multi-outcome race; asked of the research repo 2026-11-30 (docs/midterm-markets/DECISIONS.md, D32).
      if (exact) expect(c.safe).toBe(want)
      else expect(Math.abs(c.safe - want)).toBeLessThanOrEqual(2)
    })

    it('bins the contracts into the bundle’s calibration, all and contested', () => {
      const all = binCounts(pts)
      const con = binCounts(pts, (j) => pts.races.group[pts.contracts.race[j]!] === 1)
      for (const [mine, theirs] of [
        [all, b.calibration.t0.all],
        [con, b.calibration.t0.contested],
      ] as const) {
        mine.forEach((m, k) => {
          const t = theirs[k]!
          expect(m.n, `bin ${k}`).toBe(t.n)
          if (t.n > 0) {
            expect(m.wins / m.n, `bin ${k} hit rate`).toBeCloseTo(t.hit_rate!, 4)
            expect(m.sum / m.n, `bin ${k} mean price`).toBeCloseTo(t.mean_price!, 4)
          }
        })
      }
    })

    it('splits the contested contracts into the bundle’s liquidity terciles', () => {
      const sizes = [1, 2, 3].map((k) => pts.contracts.tercile.filter((t) => t === k).length)
      expect(sizes).toEqual(b.liquidity.map((l) => l.n))
      expect(sizes).toEqual(thirds(sizes.reduce((a, x) => a + x, 0)))
      for (const [k, l] of b.liquidity.entries()) {
        const vols = pts.contracts.vol.filter((_, j) => pts.contracts.tercile[j] === k + 1)
        expect(Math.min(...vols)).toBeCloseTo(l.vol_range_usd[0], 1)
        expect(Math.max(...vols)).toBeCloseTo(l.vol_range_usd[1], 1)
      }
    })

    it('draws, at rest, one visible point per scored race and one per contract in the columns', () => {
      for (const [w, ht] of [
        [390, 487],
        [832, 640],
      ] as const) {
        const s = swarmState(pts, w, ht).frame
        let shown = 0
        for (let i = 0; i < pts.races.n; i++) shown += s.a[i]! > 0 ? 1 : 0
        expect(shown).toBe(pts.races.p[3]!.filter((v) => v >= 0).length)
        const col = columnsState(pts, w, ht, true)
        expect(col.bins.map((x) => x.length)).toEqual(b.calibration.t0.all.map((x) => x.n))
        const conCols = columnsState(pts, w, ht, true, (j) => pts.races.group[pts.contracts.race[j]!] === 1)
        expect(conCols.bins.map((x) => x.length)).toEqual(b.calibration.t0.contested.map((x) => x.n))
        const ct = contestedState(pts, w, ht).frame
        let full = 0
        for (let i = 0; i < pts.races.n; i++) full += ct.a[i] === 1 ? 1 : 0
        expect(full).toBe(c.contested)
        const lq = liquidityState(pts, w, ht).frame
        let inLanes = 0
        for (let i = 0; i < size(pts); i++) inLanes += lq.a[i]! > 0 ? 1 : 0
        expect(inLanes).toBe(b.liquidity.reduce((a, l) => a + l.n, 0))
        // Every drawn point stays inside the stage.
        for (const fr of [s, ct, col.frame, lq])
          for (let i = 0; i < size(pts); i++) {
            if (fr.a[i]! === 0) continue
            expect(fr.x[i]! - fr.r[i]!).toBeGreaterThanOrEqual(0)
            expect(fr.x[i]! + fr.r[i]!).toBeLessThanOrEqual(w)
            expect(fr.y[i]! - fr.r[i]!).toBeGreaterThanOrEqual(0)
            expect(fr.y[i]! + fr.r[i]!).toBeLessThanOrEqual(ht)
          }
      }
    })
  })
}

describe('post-hoc numbers agree with the pre-registered ones they share', () => {
  const b = JSON.parse(readFileSync('public/data/midterm-markets.json', 'utf8')) as import('@/lib/midterm/types').Bundle
  it.skipIf(!b.post_hoc)('the contested band is the headline\'s contested accuracy', () => {
    const c = b.post_hoc!.implied_vs_actual.contested
    expect(c.n).toBe(b.headline.accuracy_contested.n)
    expect(c.win_rate).toBeCloseTo(b.headline.accuracy_contested.value, 12)
    expect(c.wins).toBe(Math.round(c.n * c.win_rate))
    expect(b.post_hoc!.h2_per_race.n).toBe(b.headline.accuracy_contested.n)
  })
  it.skipIf(!b.post_hoc)('the three bands count every race with a single favourite', () => {
    const v = b.post_hoc!.implied_vs_actual
    expect(v.safe.n + v.between.n + v.contested.n).toBe(b.headline.accuracy_all.n)
    expect(v.safe.n).toBe(Math.round(b.headline.share_safe.value * b.headline.share_safe.n))
    expect(v.safe.wins + v.between.wins + v.contested.wins).toBe(Math.round(b.headline.accuracy_all.value * b.headline.accuracy_all.n))
    expect(b.post_hoc!.label).toMatch(/post-hoc/)
  })
})

