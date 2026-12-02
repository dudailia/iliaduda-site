import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { Q, upsets } from '@/lib/midterm/derive'
import { load } from '@/lib/midterm/load'
import { pagePoints } from '@/lib/midterm/page'

/**
 * The explorer's "Favourite lost" list: every race whose favourite lost at T-0, the dearest favourite first. It is
 * derived from the bundle alone; where the research checkout is present (MM_RESEARCH_DIR, or ~/code/midterm-markets),
 * it is also checked against the research session's own table of upsets (summary.json, post_hoc.upsets).
 */
const DIR = process.env.MM_RESEARCH_DIR ?? join(homedir(), 'code/midterm-markets')
const SUMMARY = join(DIR, 'results/summary.json')
const has = existsSync(SUMMARY)

describe('the favourite-lost filter', () => {
  const pts = pagePoints()
  const b = load().bundle
  const list = upsets(pts)

  it('holds exactly the races whose favourite lost, as the bundle says', () => {
    const want = b.races.filter((r) => r.favorite_won_t0 === false).map((r) => r.race_id)
    expect(list.map((i) => pts.races.id[i]).sort()).toEqual([...want].sort())
    expect(list.length).toBe(b.headline.accuracy_all.n - Math.round(b.headline.accuracy_all.value * b.headline.accuracy_all.n))
  })

  it('puts the dearest favourite first, at the bundle’s price', () => {
    const byId = new Map(b.races.map((r) => [r.race_id, r]))
    for (let k = 0; k < list.length; k++) {
      const i = list[k]!
      const r = byId.get(pts.races.id[i]!)!
      expect(pts.races.favP[i]! / Q).toBeCloseTo(r.favorite_p_t0!, 4)
      if (k > 0) expect(pts.races.favP[list[k - 1]!]!).toBeGreaterThanOrEqual(pts.races.favP[i]!)
    }
  })

  it.skipIf(!has)('matches the research table of upsets (summary.json post_hoc.upsets)', () => {
    const s = JSON.parse(readFileSync(SUMMARY, 'utf8')) as { post_hoc?: { upsets?: { race_id: string; favorite_p_t0: number }[] } }
    const theirs = s.post_hoc?.upsets
    if (!theirs) throw new Error('summary.json has no post_hoc.upsets')
    expect(list.map((i) => pts.races.id[i]).sort()).toEqual(theirs.map((u) => u.race_id).sort())
    // The same order, up to ties at the bundle's precision (a hundredth of a cent).
    const rank = (p: number) => Math.round(p * Q)
    expect(list.map((i) => pts.races.favP[i])).toEqual(theirs.map((u) => rank(u.favorite_p_t0)))
  })
})
