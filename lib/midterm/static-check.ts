import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { load } from './load'
import { STATIC, derived, type StaticName } from './static'

/**
 * The build's check on Fig. 1's committed files (static.ts, D69). Only the page imports it, never a route, so no
 * server function traces its filesystem read.
 */
let checked = false
/** Throws, failing the build, when a committed file is not exactly what the real bundle derives. */
export function assertStaticData(root = process.cwd()): void {
  const here = root === process.cwd()
  if ((here && checked) || load().fixture) return
  for (const name of Object.keys(STATIC) as StaticName[]) {
    const path = join(root, STATIC[name])
    let file: string
    try {
      file = readFileSync(/*turbopackIgnore: true*/ path, 'utf8')
    } catch {
      throw new Error(`midterm-markets: ${STATIC[name]} is missing. Run pnpm data:midterm to write it from the bundle.`)
    }
    if (file !== derived(name)) {
      throw new Error(`midterm-markets: ${STATIC[name]} differs from the bundle's derivation. Run pnpm data:midterm and commit it.`)
    }
  }
  if (here) checked = true
}
