import { join } from 'node:path'
import { load } from './load'
import { pagePoints } from './page'
import { trails } from './trails'

/**
 * Fig. 1's two client files, points.json and trails.json, are plain files in public/ (DECISIONS.md, D69), so every
 * server sends them as a static file: compressed by `next start` as on Vercel, and present under `next dev` with no
 * build step. They are derived from the bundle, so they are committed beside it and checked against it:
 *
 * - `pnpm data:midterm` writes them from the real bundle (tests/midterm-static-data.test.ts with MM_WRITE=1);
 * - that test fails while either file differs from a fresh derivation;
 * - the page's own build fails the same way (static-check.ts), so a stale or hand-edited file can never deploy.
 *
 * A fixture build (MM_FIXTURE=1, local only) never reads them: its page asks for /data/midterm-markets/fixture/*,
 * a route that exists in fixture builds alone, so synthetic points never reach public/.
 */

export const STATIC = {
  'points.json': join('public', 'data', 'midterm-markets', 'points.json'),
  'trails.json': join('public', 'data', 'midterm-markets', 'trails.json'),
} as const
export type StaticName = keyof typeof STATIC

/** The file's bytes as a fresh derivation from the bundle this build reads. */
export function derived(name: StaticName): string {
  return JSON.stringify(name === 'points.json' ? pagePoints() : trails())
}

/** Where the page asks for a file: public/ on every real build, the fixture-only route on a fixture build. */
export function staticUrl(name: StaticName, version: string): string {
  return `/data/midterm-markets/${load().fixture ? 'fixture/' : ''}${name}?v=${version}`
}
