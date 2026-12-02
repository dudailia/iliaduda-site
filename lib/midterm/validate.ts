import { SNAPS, type Bundle } from './types'

/**
 * A runtime check that a bundle has SCHEMA.md's shape, written by hand (no schema library ships with the site). It
 * throws on the first thing it finds wrong, naming the path, so a malformed bundle fails the build loudly rather than
 * rendering a page with a hole in it.
 */

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const isProb = (x: unknown) => x === null || (isNum(x) && x >= 0 && x <= 1)

function need(ok: unknown, path: string, what: string): asserts ok {
  if (!ok) throw new Error(`midterm-markets bundle: ${path} ${what}`)
}

function rate(r: unknown, path: string) {
  const o = r as { value?: unknown; n?: unknown; ci?: unknown }
  need(o && typeof o === 'object', path, 'is missing')
  need(isNum(o.value), `${path}.value`, 'is not a number')
  need(isNum(o.n) && Number.isInteger(o.n), `${path}.n`, 'is not a count')
  if (o.ci !== undefined) need(Array.isArray(o.ci) && o.ci.length === 2, `${path}.ci`, 'is not an interval')
}

export function validate(json: unknown): Bundle {
  const b = json as Bundle
  need(b && typeof b === 'object', '', 'is not an object')
  need(b.meta && typeof b.meta.synthetic === 'boolean', 'meta.synthetic', 'is not a boolean')
  need(typeof b.meta.research_commit === 'string' && b.meta.research_commit !== '', 'meta.research_commit', 'is empty')
  for (const s of SNAPS) need(typeof b.meta.snapshots?.[s] === 'string', `meta.snapshots.${s}`, 'is missing')
  need(Array.isArray(b.meta.venues) && b.meta.venues.length >= 1, 'meta.venues', 'is empty')
  need(Array.isArray(b.meta.press_context), 'meta.press_context', 'is not a list')
  for (const k of ['accuracy_all', 'accuracy_contested', 'share_safe', 'brier_all', 'brier_contested'] as const) rate(b.headline?.[k], `headline.${k}`)
  for (const s of SNAPS)
    for (const g of ['all', 'contested'] as const) {
      const bins = b.calibration?.[s]?.[g]
      need(Array.isArray(bins) && bins.length === 10, `calibration.${s}.${g}`, 'does not have ten bins')
      bins.forEach((x, i) => {
        need(isNum(x.n), `calibration.${s}.${g}[${i}].n`, 'is not a count')
        need(x.n > 0 || (x.hit_rate === null && x.mean_price === null), `calibration.${s}.${g}[${i}]`, 'is empty but has rates')
        need(isProb(x.hit_rate) && isProb(x.mean_price), `calibration.${s}.${g}[${i}]`, 'has a rate outside 0..1')
      })
    }
  need(Array.isArray(b.liquidity) && b.liquidity.length === 3, 'liquidity', 'does not have three terciles')
  need(b.verdicts && typeof b.verdicts.h1 === 'string' && typeof b.verdicts.h2 === 'string' && typeof b.verdicts.h3 === 'string', 'verdicts', 'lacks h1..h3')
  need(b.power && isNum(b.power.h2_mde), 'power.h2_mde', 'is not a number')
  // Optional (SCHEMA.md, 2026-12-01); where it is present, whole, and labelled.
  if (b.post_hoc != null) {
    const ph = b.post_hoc
    need(typeof ph.label === 'string' && /post-hoc/i.test(ph.label), 'post_hoc.label', 'does not say post-hoc')
    const h = ph.h2_per_race
    need(h && [h.n, h.z, h.p_value, h.mde, h.mean_price, h.win_rate].every(isNum) && typeof h.verdict_unchanged === 'boolean', 'post_hoc.h2_per_race', 'is incomplete')
    for (const g of ['contested', 'between', 'safe'] as const) {
      const x = ph.implied_vs_actual?.[g]
      need(x && [x.n, x.mean_favorite_price, x.wins, x.win_rate, x.ci?.[0], x.ci?.[1]].every(isNum), `post_hoc.implied_vs_actual.${g}`, 'is incomplete')
    }
  }
  need(Array.isArray(b.races) && b.races.length > 0, 'races', 'is empty')
  need(Array.isArray(b.contracts) && b.contracts.length > 0, 'contracts', 'is empty')
  const ids = new Set(b.races.map((r) => r.race_id))
  for (const [i, c] of b.contracts.entries()) {
    need(ids.has(c.race_id), `contracts[${i}].race_id`, `(${c.race_id}) names no race`)
    need(typeof c.won === 'boolean', `contracts[${i}].won`, 'is not a boolean')
    for (const s of SNAPS) need(isProb(c.p?.[s]), `contracts[${i}].p.${s}`, 'is not a probability or null')
  }
  // No party field anywhere (SCHEMA.md, Rules).
  need(!/"party"\s*:/i.test(JSON.stringify(b.races.slice(0, 50))), 'races', 'carry a party field')
  return b
}
