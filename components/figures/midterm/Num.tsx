import { fmt, type Format, type NumKey } from '@/lib/midterm/format'
import { load } from '@/lib/midterm/load'

/**
 * Every figure in /midterm-markets' prose, and the only way one gets there (STORYBOARD, Gates 2): a key into the
 * bundle and a format. The copy holds no digit of its own; tests/midterm-copy.test.ts fails on one, and the rendered
 * page's digits must all sit inside [data-num] (tests/e2e/midterm.spec.ts).
 */
export function Num({ k, f }: { k: NumKey; f: Format }) {
  return <span data-num={k}>{fmt(load().bundle, k, f)}</span>
}

/** A definition fixed in the pre-registration (a threshold, the interval's level), set as a number like any other. */
export function Def({ v, f }: { v: number; f: Format }) {
  return <span data-num="def">{fmtDef(v, f)}</span>
}

import { FORMATS } from '@/lib/midterm/format'
const fmtDef = (v: number, f: Format) => FORMATS[f](v)
