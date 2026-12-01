import { at, CONTESTED, SAFE } from './derive'
import { load } from './load'
import { series } from './page'
import { SNAPS, type Snap } from './types'

/**
 * The price paths /midterm-markets draws, from the series file. The series is Polymarket's own price history, which
 * differs from the last trade (the pre-registration's snapshot price, `races[].winner_p`) by up to about 0.04. So a path
 * is corrected to meet winner_p exactly at every snapshot, the correction falling linearly between snapshots
 * (DECISIONS.md, D33): the points rest exactly at the bundle's prices, and move between them along the series' shape.
 */

const STEP_H = 12

function snapTimes(): number[] {
  const m = load().bundle.meta.snapshots
  return SNAPS.map((s) => Date.parse(m[s]) / 1000)
}

/** A race's winner path, sampled every `stepH` hours from T-30 to T-0, corrected to winner_p at the snapshots. */
export function correctedPath(raceId: string, stepH = STEP_H): { t: number; p: number }[] {
  const b = load().bundle
  const race = b.races.find((r) => r.race_id === raceId)
  const raw = series()[raceId]?.polymarket
  if (!race || !raw || raw.length === 0) return []
  const knots = snapTimes()
  const want = SNAPS.map((s: Snap) => race.winner_p?.[s] ?? at(raw, knots[SNAPS.indexOf(s)]!))
  const corr = knots.map((t, k) => (want[k] == null ? 0 : want[k]! - (at(raw, t) ?? want[k]!)))
  const out: { t: number; p: number }[] = []
  for (let t = knots[0]!; t <= knots[3]! + 1; t += stepH * 3600) {
    const v = at(raw, t)
    if (v == null) {
      out.push({ t, p: -1 })
      continue
    }
    const k = t >= knots[2]! ? 2 : t >= knots[1]! ? 1 : 0
    const f = Math.min(1, Math.max(0, (t - knots[k]!) / (knots[k + 1]! - knots[k]!)))
    const c = corr[k]! + (corr[k + 1]! - corr[k]!) * f
    out.push({ t, p: Math.min(1, Math.max(0, v + c)) })
  }
  return out
}

/** Act 4's file: every race's corrected path at 12-hour steps, prices ×10,000. */
export function trails() {
  const b = load().bundle
  const knots = snapTimes()
  return {
    step_h: STEP_H,
    t0: knots[0]!,
    snaps: knots,
    paths: b.races.map((r) => correctedPath(r.race_id).map((x) => (x.p < 0 ? -1 : Math.round(x.p * 10000)))),
  }
}

/** One race for the explorer. */
export function raceDetail(id: string) {
  const b = load().bundle
  const r = b.races.find((x) => x.race_id === id)
  if (!r) return null
  const s = series()[id]
  const contracts = b.contracts
    .filter((c) => c.race_id === id)
    .map((c) => ({ label: c.outcome_label, won: c.won, p: c.p.t0, vol: c.vol24h_usd }))
  const fav = r.favorite_p_t0 ?? null
  return {
    id,
    label: r.label,
    office: r.office,
    winner: s?.winner_outcome_label ?? contracts.find((c) => c.won)?.label ?? '',
    favWon: r.favorite_won_t0,
    group: r.contested_t0 == null ? null : r.contested_t0 ? 'contested' : fav != null && fav >= SAFE ? 'safe' : fav != null && fav < CONTESTED ? 'contested' : 'between',
    favP: fav,
    winnerP: r.winner_p ?? null,
    path: correctedPath(id, 6).map((x) => [x.t, x.p < 0 ? null : Math.round(x.p * 10000) / 10000] as const),
    contracts,
  }
}
