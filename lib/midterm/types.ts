/**
 * The site bundle for /midterm-markets, as docs/midterm-markets/SCHEMA.md fixes it. The research repo writes it; this
 * page reads it and nothing else. Probabilities are 0..1; a missing price is null, never 0. No party field anywhere.
 *
 * The study is Polymarket only (2026-11-30): `meta.venues` holds one venue, and `cross_venue` and `verdicts.h4` are
 * absent or null. The types keep them optional so a bundle with either shape is read the same way.
 */

export type Snap = 't30' | 't7' | 't1' | 't0'
export const SNAPS: readonly Snap[] = ['t30', 't7', 't1', 't0']

export type Interval = readonly [number | null, number | null]

export interface Rate {
  readonly value: number
  readonly n: number
  readonly ci?: Interval
}

export interface CalBin {
  readonly lo: number
  readonly hi: number
  readonly n: number
  readonly mean_price: number | null
  readonly hit_rate: number | null
  readonly ci: Interval
}

export interface Tercile {
  readonly tercile: 'thin' | 'mid' | 'thick'
  readonly vol_range_usd: readonly [number, number]
  readonly n: number
  readonly brier: number
  readonly accuracy: number | null
}

export interface Race {
  readonly race_id: string
  readonly label: string
  readonly office: 'senate' | 'house' | 'governor'
  readonly state: string
  readonly district: string | number | null
  readonly venues: readonly string[]
  /** Null for a race with no single favourite at T-0 (a tie). */
  readonly contested_t0: boolean | null
  readonly favorite_won_t0: boolean | null
  readonly gap_t0?: number | null
  /** The T-0 favourite's last-trade price (added at the site's request, 2026-11-30); null for a tie. */
  readonly favorite_p_t0?: number | null
  /** The eventual winner's last-trade price at each snapshot; null where it had not traded. */
  readonly winner_p?: Readonly<Partial<Record<Snap, number | null>>>
}

export interface Contract {
  readonly id: string
  readonly venue: string
  readonly race_id: string
  readonly outcome_label: string
  readonly won: boolean
  readonly p: Readonly<Record<Snap, number | null>>
  readonly stale_s?: { readonly t0?: number | null }
  readonly vol24h_usd: number | null
}

export interface PressItem {
  readonly claim_paraphrase: string
  readonly source_name: string
  readonly url: string
  readonly date: string
}

export interface Venue {
  readonly id: string
  readonly label: string
  readonly source_url: string
  readonly coverage_note?: string
}

export interface Bundle {
  readonly meta: {
    readonly synthetic: boolean
    readonly generated_at: string
    readonly research_commit: string
    readonly prereg_tag: string | null
    readonly data_pulled_at: string
    readonly snapshots: Readonly<Record<Snap, string>>
    readonly venues: readonly Venue[]
    readonly counts: { readonly races: number; readonly contracts: number; readonly races_on_both?: number; readonly excluded: number }
    readonly press_context: readonly PressItem[]
  }
  readonly headline: {
    readonly accuracy_all: Rate
    readonly accuracy_contested: Rate
    readonly share_safe: Rate
    readonly brier_all: Rate
    readonly brier_contested: Rate
    readonly brier_coinflip: number
  }
  readonly calibration: Readonly<Record<Snap, { readonly all: readonly CalBin[]; readonly contested: readonly CalBin[] }>>
  readonly liquidity: readonly Tercile[]
  readonly cross_venue?: { readonly n: number; readonly mean_abs_gap_t0: number; readonly max_abs_gap_t0: number } | null
  readonly verdicts: { readonly h1: string; readonly h2: string; readonly h3: string; readonly h4?: string | null }
  readonly power: { readonly h2_mde: number; readonly note: string }
  /**
   * Added after the results were published (research repo, 2026-12-01): not part of the pre-registered analysis and
   * not used for any verdict. Optional: a bundle without it renders nothing post-hoc. Every number from it is shown
   * beside `label`.
   */
  readonly post_hoc?: PostHoc | null
  readonly races: readonly Race[]
  readonly contracts: readonly Contract[]
}

export interface PostHocBand {
  readonly n: number
  readonly mean_favorite_price: number
  readonly wins: number
  readonly win_rate: number
  readonly ci: readonly [number, number]
}
export interface PostHoc {
  readonly label: string
  readonly note: string
  /** H2 counted once per contested race (its T-0 favourite), beside the pre-registered per-contract test. */
  readonly h2_per_race: {
    readonly n: number
    readonly z: number
    readonly p_value: number
    readonly mde: number
    readonly mean_price: number
    readonly win_rate: number
    readonly unit: string
    readonly verdict_unchanged: boolean
  }
  /** The favourite's average price against how often it won, by group at T-0. Descriptive. */
  readonly implied_vs_actual: Readonly<Record<'contested' | 'between' | 'safe', PostHocBand>>
}

export interface Series {
  readonly meta: { readonly synthetic: boolean; readonly research_commit: string; readonly step_hours: number }
  readonly series: Readonly<Record<string, { readonly winner_outcome_label: string } & Readonly<Record<string, unknown>>>>
}

/** The three pre-written outcomes a hypothesis card can take. */
export type Verdict = 'supported' | 'not_supported' | 'inconclusive'

/** A verdict as the research repo may spell it ("not supported", "inconclusive (low power)", …), as one of the three. */
export function verdict(raw: string | null | undefined): Verdict | null {
  if (!raw) return null
  const s = raw.toLowerCase().replace(/[^a-z]+/g, ' ').trim()
  if (s.startsWith('inconclusive')) return 'inconclusive'
  if (s === 'not supported' || s === 'unsupported' || s.startsWith('not supported')) return 'not_supported'
  if (s === 'supported') return 'supported'
  return null
}
