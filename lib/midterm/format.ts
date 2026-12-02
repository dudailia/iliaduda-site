import type { Bundle } from './types'

/**
 * How /midterm-markets sets its numbers, and the keys a number may come from. Every figure in the page's prose is a
 * key into the bundle and a format (components/figures/midterm/Num.tsx); the copy holds no digit of its own.
 */

const MINUS = '−'

export const FORMATS = {
  /** A share as a whole percentage: 0.9124 → "91%". */
  pct0: (x: number) => `${Math.round(x * 100)}%`,
  /** A share to one decimal: 0.9124 → "91.2%". */
  pct1: (x: number) => `${(x * 100).toFixed(1)}%`,
  /** A count: 1234 → "1,234". */
  int: (x: number) => Math.round(x).toLocaleString('en-US'),
  /** A Brier score, three decimals: 0.1234 → "0.123". */
  brier: (x: number) => x.toFixed(3),
  /** A probability as a price in cents: 0.62 → "62¢". */
  cents: (x: number) => `${Math.round(x * 100)}¢`,
  /** Percentage points: 0.08 → "8 points". */
  points: (x: number) => `${Math.round(x * 100)} points`,
  /** Dollars, whole: 12345.6 → "$12,346". */
  usd: (x: number) => `$${Math.round(x).toLocaleString('en-US')}`,
  /** A signed difference in percentage points: −0.21 → "−21 points". */
  dpoints: (x: number) => `${x < 0 ? MINUS : x > 0 ? '+' : ''}${Math.abs(Math.round(x * 100))} points`,
  /** A share to one decimal, or two where one would round a share under 1 up to "100.0%": 0.99956 → "99.96%". */
  pct1n: (x: number) => (x < 1 && x >= 0.9995 ? `${(x * 100).toFixed(2)}%` : `${(x * 100).toFixed(1)}%`),
  /** A test statistic, two decimals, with a true minus: −0.987 → "−0.99". */
  z: (x: number) => `${x < 0 ? MINUS : ''}${Math.abs(x).toFixed(2)}`,
  /** A probability as a plain decimal, two places: 0.3237 → "0.32" (a p-value). */
  dec2: (x: number) => x.toFixed(2),
} as const
export type Format = keyof typeof FORMATS

type Rates = 'accuracy_all' | 'accuracy_contested' | 'share_safe' | 'brier_all' | 'brier_contested'
type Terc = 0 | 1 | 2

/** Every number the prose may print. A key outside this list is a type error, so a typo cannot reach the page. */
export type NumKey =
  | `headline.${Rates}.value`
  | `headline.${Rates}.n`
  | `headline.${'accuracy_all' | 'accuracy_contested'}.ci.${0 | 1}`
  | 'headline.brier_coinflip'
  | `meta.counts.${'races' | 'contracts' | 'excluded'}`
  | 'power.h2_mde'
  // Post-hoc (not pre-registered; shown only beside its label, and only where the bundle has it).
  | `post_hoc.h2_per_race.${'n' | 'z' | 'p_value' | 'mde' | 'mean_price' | 'win_rate'}`
  | `post_hoc.implied_vs_actual.${'contested' | 'between' | 'safe'}.${'n' | 'mean_favorite_price' | 'wins' | 'win_rate'}`
  | `post_hoc.implied_vs_actual.${'contested' | 'between' | 'safe'}.ci.${0 | 1}`
  | `liquidity.${Terc}.${'n' | 'brier' | 'accuracy'}`
  | `liquidity.${Terc}.vol_range_usd.${0 | 1}`
  // Derived on the page from the bundle (lib/midterm/format.ts, derived()), each checked against the bundle in tests.
  | 'derived.safe_races'
  | 'derived.contested_races'
  | 'derived.contested_misses'
  | 'derived.accuracy_gap'
  | 'derived.upsets'

/** The derived numbers: each a plain function of the bundle's own. */
export function derived(b: Bundle): Record<string, number> {
  const all = b.headline.accuracy_all
  const con = b.headline.accuracy_contested
  return {
    safe_races: Math.round(b.headline.share_safe.value * b.headline.share_safe.n),
    contested_races: con.n,
    contested_misses: Math.round(con.n * (1 - con.value)),
    accuracy_gap: con.value - all.value,
    upsets: Math.round(all.n * (1 - all.value)),
  }
}

/** The value at a key, or throws: a key the bundle does not hold fails the build, not the reader. */
export function value(b: Bundle, k: NumKey): number {
  if (k.startsWith('derived.')) {
    const v = derived(b)[k.slice('derived.'.length)]
    if (v === undefined || !Number.isFinite(v)) throw new Error(`midterm-markets: no derived number ${k}`)
    return v
  }
  let cur: unknown = b
  for (const part of k.split('.')) cur = (cur as Record<string, unknown> | null)?.[part]
  if (typeof cur !== 'number' || !Number.isFinite(cur)) throw new Error(`midterm-markets: the bundle has no number at ${k}`)
  return cur
}

export const fmt = (b: Bundle, k: NumKey, f: Format) => FORMATS[f](value(b, k))

/** "3 November 2026", from an ISO date or time (UTC calendar date of the instant, as the snapshot labels read it). */
export function day(iso: string): string {
  const d = new Date(iso.length <= 10 ? `${iso}T12:00:00Z` : iso)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/New_York' })
}
/** "3 Nov", the short form for the snapshot rail. */
export function short(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'America/New_York' })
}
