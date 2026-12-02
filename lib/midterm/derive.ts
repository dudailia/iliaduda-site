import { SNAPS, type Bundle, type Snap } from './types'

/**
 * What the page derives from the bundle, by the pre-registration's own definitions (PREREGISTRATION.md, Units and
 * Definitions). The tests hold every count here equal to the bundle's own.
 *
 * Two kinds of point, because the study has two units:
 * - a race (accuracy: one forecast per race; Acts 0, 1, 2 and 4 draw races), at the eventual winner's price;
 * - a contract (calibration and Brier: one forecast per outcome contract; Acts 3 and 5 draw contracts).
 * A race's contracts start from the race's own point, so a race splits into its contracts and folds back.
 *
 * Safe at a snapshot: the favourite at 0.90 or more. Contested: below 0.85. Between: neither. The bundle's
 * `races[].contested_t0` is used as it is; safe versus between needs the favourite's price, which the bundle gives as
 * `races[].favorite_p_t0` where present, and otherwise is taken from the race's contracts or, failing those, as one
 * minus the winner's price (a two-outcome race). tests/midterm-parity.test.ts checks the result against share_safe.
 */

export const SAFE = 0.9
export const CONTESTED = 0.85
export const SNAP_IDX: Record<Snap, number> = { t30: 0, t7: 1, t1: 2, t0: 3 }

export type Group = 'safe' | 'contested' | 'between'

/** The series file's shape for one race (one venue). */
export interface RaceSeries {
  readonly winner_outcome_label: string
  readonly polymarket?: readonly (readonly [number, number])[]
}

/** The page's point data, plain arrays (the client's JSON is exactly this). Prices ×Q; -1 where null. */
export interface Points {
  readonly races: {
    readonly n: number
    readonly id: readonly string[]
    readonly label: readonly string[]
    readonly office: readonly string[]
    /** The eventual winner's price at each snapshot (t30, t7, t1, t0). */
    readonly p: readonly (readonly number[])[]
    /** Group at T-0: 0 safe, 1 contested, 2 between, -1 no single favourite (a tie). */
    readonly group: readonly number[]
    /** Whether the favourite won at T-0: 1, 0, or -1 for the tie. */
    readonly favWon: readonly number[]
    /** The favourite's price at T-0, ×Q (-1 for the tie): the explorer sorts the upsets by it. */
    readonly favP: readonly number[]
  }
  readonly contracts: {
    readonly n: number
    readonly p: readonly (readonly number[])[]
    readonly race: readonly number[]
    readonly won: readonly number[]
    readonly vol: readonly number[]
    /** Liquidity tercile of a contested contract: 0 none, 1 thin, 2 mid, 3 thick. */
    readonly tercile: readonly number[]
    /** Calibration bin at T-0, from the unrounded price (the research repo's rule, floor(p × 10), the last bin closed). */
    readonly bin: readonly number[]
  }
}

/** Prices are stored ×Q, rounded (a hundredth of a cent: a tenth of a pixel on the widest stage). Bins are computed from
 *  the unrounded price (`contracts.bin`), so rounding never moves a contract across a bin edge. */
export const Q = 10_000
const q = (v: number | null | undefined) => (v == null ? -1 : Math.round(v * Q))

/** The series' price at or before a time, the snapshot rule (no look-ahead). */
export function at(path: readonly (readonly [number, number])[] | undefined, t: number): number | null {
  if (!path || path.length === 0) return null
  let v: number | null = null
  for (const [ts, p] of path) {
    if (ts > t) break
    v = p
  }
  return v
}

type RaceExtras = { winner_p?: Partial<Record<Snap, number | null>>; favorite_p_t0?: number | null }

/** Sizes of numpy's array_split into three: the first n % 3 parts one larger. */
export const thirds = (n: number) => [0, 1, 2].map((k) => Math.floor(n / 3) + (k < n % 3 ? 1 : 0))

export function points(b: Bundle, series: Readonly<Record<string, RaceSeries>>): Points {
  const snapT = Object.fromEntries(SNAPS.map((s) => [s, Date.parse(b.meta.snapshots[s]) / 1000])) as Record<Snap, number>
  const byRace = new Map<string, number[]>()
  b.contracts.forEach((c, i) => {
    const l = byRace.get(c.race_id)
    if (l) l.push(i)
    else byRace.set(c.race_id, [i])
  })
  const raceIndex = new Map(b.races.map((r, i) => [r.race_id, i]))

  const rp = SNAPS.map(() => [] as number[])
  const group: number[] = []
  const favWon: number[] = []
  const favP: number[] = []
  b.races.forEach((r) => {
    const x = r as typeof r & RaceExtras
    const cs = byRace.get(r.race_id) ?? []
    const win = cs.find((i) => b.contracts[i]!.won)
    const path = series[r.race_id]?.polymarket
    for (const s of SNAPS) {
      const v = x.winner_p?.[s] ?? (win !== undefined ? b.contracts[win]!.p[s] : null) ?? at(path, snapT[s])
      rp[SNAP_IDX[s]]!.push(q(v))
    }
    if (r.favorite_won_t0 == null || r.contested_t0 == null) {
      group.push(-1)
      favWon.push(-1)
      favP.push(-1)
      return
    }
    favWon.push(r.favorite_won_t0 ? 1 : 0)
    const wp = rp[3]![rp[3]!.length - 1]! / Q
    let fav = x.favorite_p_t0 ?? null
    if (fav == null) {
      if (r.favorite_won_t0) fav = wp
      else {
        const others = cs.filter((i) => !b.contracts[i]!.won).map((i) => b.contracts[i]!.p.t0 ?? 0)
        fav = others.length ? Math.max(...others) : 1 - wp
      }
    }
    favP.push(q(fav))
    if (r.contested_t0) {
      group.push(1)
      return
    }
    group.push(fav >= SAFE ? 0 : 2)
  })

  // Contested contracts, by volume, into terciles as the research repo splits them (numpy array_split).
  const terc = new Array<number>(b.contracts.length).fill(0)
  const contested = b.contracts
    .map((c, i) => [c, i] as const)
    .filter(([c]) => group[raceIndex.get(c.race_id)!] === 1)
    .sort(([a, ia], [c, ic]) => (a.vol24h_usd ?? 0) - (c.vol24h_usd ?? 0) || ia - ic)
    .map(([, i]) => i)
  let at0 = 0
  thirds(contested.length).forEach((size, k) => {
    for (const i of contested.slice(at0, at0 + size)) terc[i] = k + 1
    at0 += size
  })

  return {
    races: {
      n: b.races.length,
      id: b.races.map((r) => r.race_id),
      label: b.races.map((r) => r.label),
      office: b.races.map((r) => r.office),
      p: rp,
      group,
      favWon,
      favP,
    },
    contracts: {
      n: b.contracts.length,
      p: SNAPS.map((s) => b.contracts.map((c) => q(c.p[s]))),
      race: b.contracts.map((c) => raceIndex.get(c.race_id) ?? -1),
      won: b.contracts.map((c) => (c.won ? 1 : 0)),
      vol: b.contracts.map((c) => (c.vol24h_usd == null ? -1 : Math.round(c.vol24h_usd * 100) / 100)),
      tercile: terc,
      bin: b.contracts.map((c) => (c.p.t0 == null ? -1 : binOf(c.p.t0))),
    },
  }
}

/** Races whose favourite lost at T-0, the biggest upset (the dearest favourite) first; ties keep the bundle's order. */
export function upsets(pts: Points): number[] {
  const out: number[] = []
  for (let i = 0; i < pts.races.n; i++) if (pts.races.favWon[i] === 0) out.push(i)
  return out.sort((i, j) => pts.races.favP[j]! - pts.races.favP[i]! || i - j)
}

/** Counts the page checks against the bundle (tests/midterm-parity.test.ts). */
export function counts(pts: Points) {
  const g = pts.races.group
  const scored = g.filter((x) => x >= 0).length
  return {
    scored,
    safe: g.filter((x) => x === 0).length,
    contested: g.filter((x) => x === 1).length,
    between: g.filter((x) => x === 2).length,
    favWon: pts.races.favWon.filter((x) => x === 1).length,
    contestedFavWon: pts.races.favWon.filter((x, i) => x === 1 && g[i] === 1).length,
  }
}

/** Ten equal bins of contract prices at T-0 ([lo, hi), the last closed): n, wins and the mean price. */
/** The bin of a price, [lo, hi) with the last closed: floor(p × 10), as the research repo bins. */
export const binOf = (v: number) => Math.min(9, Math.floor(v * 10))

export function binCounts(pts: Points, only?: (i: number) => boolean) {
  const out = Array.from({ length: 10 }, () => ({ n: 0, wins: 0, sum: 0 }))
  const p = pts.contracts.p[3]!
  for (let i = 0; i < pts.contracts.n; i++) {
    if (p[i]! < 0 || (only && !only(i))) continue
    const k = pts.contracts.bin[i]!
    out[k]!.n++
    out[k]!.sum += p[i]! / Q
    out[k]!.wins += pts.contracts.won[i]!
  }
  return out
}
