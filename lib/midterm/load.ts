import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Bundle } from './types'
import { validate } from './validate'

/**
 * Where /midterm-markets gets its numbers, and the real-data gate (STORYBOARD, Gates 1).
 *
 * The page reads one file at build time: public/data/midterm-markets.json, which the research repo writes to SCHEMA.md.
 * It is read through `fs`, never imported, so the bundle's megabyte never enters a module graph, and the synthetic
 * fixture can never be reached by an import at all.
 *
 * The fixture (tests/fixtures/midterm-markets/) is read only when MM_FIXTURE=1 and the build is not on Vercel. Every
 * other build fails: a missing bundle, a bundle that says `meta.synthetic: true`, or a fixture asked for on Vercel.
 * So nothing synthetic can ever be deployed, preview or production.
 */

export const REAL = join('public', 'data', 'midterm-markets.json')
export const FIXTURE = join('tests', 'fixtures', 'midterm-markets', 'bundle.json')
export const STRESS = join('tests', 'fixtures', 'midterm-markets', 'stress-bundle.json')
/** In every byte of the fixture (its research_commit), so a deploy build can be scanned for it. */
export const SENTINEL = 'SYNTHETIC-FIXTURE'

type Env = Readonly<Record<string, string | undefined>>

/** Whether this build may read the fixture: asked for, and not a Vercel build. */
export function fixtureAllowed(env: Env = process.env): boolean {
  return env.MM_FIXTURE === '1' && !env.VERCEL
}

/** Which file this build reads, and whether it is the fixture. Throws where the gate forbids the build. */
export function source(env: Env = process.env, root = process.cwd()): { file: string; fixture: boolean } {
  if (env.MM_FIXTURE === '1' && env.VERCEL) {
    throw new Error('midterm-markets: the synthetic fixture was asked for on a Vercel build. Deploys use the real bundle only.')
  }
  if (fixtureAllowed(env)) return { file: join(root, env.MM_FIXTURE_STRESS === '1' ? STRESS : FIXTURE), fixture: true }
  const file = join(root, REAL)
  if (!existsSync(/*turbopackIgnore: true*/ file)) {
    throw new Error(`midterm-markets: ${REAL} is missing. The page builds from the research repo's real bundle (the fixture is read locally only, with MM_FIXTURE set to 1).`)
  }
  return { file, fixture: false }
}

/** The bundle's bytes, checked: the gate refuses a synthetic bundle outside a fixture build, and a fixture inside one. */
export function check(bundle: Bundle, fixture: boolean): Bundle {
  if (!fixture && bundle.meta.synthetic) {
    throw new Error(`midterm-markets: ${REAL} says meta.synthetic: true. A synthetic bundle can never ship.`)
  }
  if (!fixture && bundle.meta.research_commit.includes(SENTINEL)) {
    throw new Error(`midterm-markets: ${REAL} is the fixture (research_commit ${SENTINEL}).`)
  }
  if (fixture && !bundle.meta.synthetic) throw new Error('midterm-markets: the fixture must say meta.synthetic: true.')
  return bundle
}

export interface Loaded {
  readonly bundle: Bundle
  readonly fixture: boolean
  /** SHA-256 of the file as read, for the method section's provenance line. */
  readonly sha256: string
  readonly bytes: number
}

let cached: Loaded | null = null

export function load(env: Env = process.env, root = process.cwd()): Loaded {
  if (cached && env === process.env && root === process.cwd()) return cached
  const { file, fixture } = source(env, root)
  // Read at build time only: every route that reads it is prerendered, so no server code traces the project.
  const raw = readFileSync(/*turbopackIgnore: true*/ file)
  const bundle = check(validate(JSON.parse(raw.toString('utf8'))), fixture)
  const out = { bundle, fixture, sha256: createHash('sha256').update(raw).digest('hex'), bytes: raw.length }
  if (env === process.env && root === process.cwd()) cached = out
  return out
}

/** The series file beside the bundle (the fixture's beside the fixture). Read only by the static data routes. */
export function seriesFile(env: Env = process.env, root = process.cwd()): string {
  const { fixture } = source(env, root)
  if (fixture) return join(root, 'tests', 'fixtures', 'midterm-markets', env.MM_FIXTURE_STRESS === '1' ? 'stress-series.json' : 'series.json')
  return join(root, 'public', 'data', 'midterm-markets-series.json')
}
