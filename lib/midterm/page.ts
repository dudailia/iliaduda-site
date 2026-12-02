import { readFileSync } from 'node:fs'
import { points, type RaceSeries } from './derive'
import { fmt } from './format'
import { load, seriesFile } from './load'
import { verdict, type Verdict } from './types'

/**
 * Everything the /midterm-markets page and its static data routes read, in one place, at build time. Server only:
 * it reads files with fs.
 */

let seriesCache: Readonly<Record<string, RaceSeries>> | null = null
export function series(): Readonly<Record<string, RaceSeries>> {
  if (!seriesCache) seriesCache = (JSON.parse(readFileSync(/*turbopackIgnore: true*/ seriesFile(), 'utf8')) as { series: Record<string, RaceSeries> }).series
  return seriesCache
}

export function pagePoints() {
  return points(load().bundle, series())
}

/**
 * The data files' version: the bundle's SHA-256 and the format of the derived files. Every client URL carries it, so a
 * browser holding an older file (cached for an hour) never pairs it with newer code: a new bundle or a new format is a
 * new URL. Bump FORMAT whenever derive.ts or trails.ts change what they write.
 */
const FORMAT = 2
export function dataVersion(): string {
  return `${FORMAT}-${load().sha256.slice(0, 12)}`
}

/** The research repository, where the pre-registration and the analysis live. */
export const RESEARCH_REPO = 'https://github.com/dudailia/midterm-markets'

/** Where the data comes from, credited on the page: Polymarket's public API (its documentation), under its terms. */
export const POLYMARKET_API = 'https://docs.polymarket.com'
export const POLYMARKET_TERMS = 'https://polymarket.com/tos'

export function title(): string {
  const b = load().bundle
  return `Polymarket called ${fmt(b, 'headline.accuracy_all.value', 'pct0')} of the 2026 midterms, and ${fmt(b, 'headline.accuracy_contested.value', 'pct0')} of the close races`
}

/** The title as the page sets it: the same words, each number marked as the bundle's (Gate 2). */
export function titleParts(): { text: string; num?: string }[] {
  const b = load().bundle
  return [
    { text: 'Polymarket called ' },
    { text: fmt(b, 'headline.accuracy_all.value', 'pct0'), num: 'headline.accuracy_all.value' },
    { text: ' of the 2026 midterms, and ' },
    { text: fmt(b, 'headline.accuracy_contested.value', 'pct0'), num: 'headline.accuracy_contested.value' },
    { text: ' of the close races' },
  ]
}

export function verdicts(): { h1: Verdict | null; h2: Verdict | null; h3: Verdict | null; h4: Verdict | null } {
  const v = load().bundle.verdicts
  return { h1: verdict(v.h1), h2: verdict(v.h2), h3: verdict(v.h3), h4: verdict(v.h4 ?? null) }
}
