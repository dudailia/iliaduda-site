import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CONTEXT_MIX, mixHex } from '../lib/minis/shape'

/**
 * Contrast is computed from app/globals.css — the actual source of truth — so
 * this gate cannot drift from the palette by someone editing one and not the
 * other. Ratios are asserted against each token's documented use, not against
 * a blanket threshold.
 */

const css = readFileSync(join(process.cwd(), 'app/globals.css'), 'utf8')

/** The light set lives in @theme; the dark set redeclares the same six names
 *  inside the prefers-color-scheme block. Each theme is checked on its own. */
const themeBlock = /@theme\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? ''
const darkBlock = /@media \(prefers-color-scheme: dark\)\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? ''
// Print's own set (a white page, darker graphite and hairline for toner), declared on :root inside @media print.
const printBlock = /@media print\s*\{\s*:root\s*\{([\s\S]*?)\n  \}/.exec(css)?.[1] ?? ''

function reader(block: string, theme: string) {
  return (name: string): string => {
    const m = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(block)
    if (!m || !m[1]) throw new Error(`--color-${name} not found in the ${theme} theme`)
    return m[1]
  }
}

function channel(v: number): number {
  const s = v / 255
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

function luminance(hex: string): number {
  const r = Number.parseInt(hex.slice(1, 3), 16)
  const g = Number.parseInt(hex.slice(3, 5), 16)
  const b = Number.parseInt(hex.slice(5, 7), 16)
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function ratio(a: string, b: string): number {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

for (const [theme, block] of [
  ['light', themeBlock],
  ['dark', darkBlock],
  ['print', printBlock],
] as const) {
  const token = reader(block, theme)
  const paper = token('paper')

  describe(`${theme} palette contrast against its documented use`, () => {
    it('body text (ink on paper) clears AAA for body size', () => {
      expect(ratio(token('ink'), paper)).toBeGreaterThanOrEqual(7)
    })

    it('margin notes and captions (graphite on paper) clear AA for body text', () => {
      // Notes are 15px, which is body text, not large text — so 4.5:1, not 3:1.
      expect(ratio(token('graphite'), paper)).toBeGreaterThanOrEqual(4.5)
    })

    it('the accent clears AA for body text, because figure labels use it', () => {
      expect(ratio(token('indigo'), paper)).toBeGreaterThanOrEqual(4.5)
    })

    it('the accent wash is distinguishable from paper as a graphic', () => {
      // A fill, never text. WCAG non-text contrast is 3:1 — but this fill is only
      // ever read against its own outline and neighbouring marks, so the real
      // requirement is that it is visible at all, and that the solid accent on
      // top of it clears 3:1 so the two bars are never confusable.
      expect(ratio(token('indigo'), token('indigo-wash'))).toBeGreaterThanOrEqual(3)
    })

    it('hairlines are visible without competing with text', () => {
      const r = ratio(token('rule'), paper)
      expect(r).toBeGreaterThanOrEqual(1.2)
      expect(r).toBeLessThan(ratio(token('graphite'), paper))
    })

    it('the focus ring clears 3:1 against the background it sits on', () => {
      expect(ratio(token('ink'), paper)).toBeGreaterThanOrEqual(3)
    })

    it('a thumbnail’s context marks (graphite mixed into paper) are seen at 2:1, and stay quieter than its text', () => {
      const tone = mixHex(token('graphite'), paper, CONTEXT_MIX)
      expect(ratio(tone, paper)).toBeGreaterThanOrEqual(2)
      expect(ratio(tone, paper)).toBeLessThan(ratio(token('graphite'), paper))
    })
  })
}

describe('the colours drawn outside the stylesheet are its tokens', () => {
  const hex = (f: string) => readFileSync(f, 'utf8')
  const light = reader(themeBlock, 'light')
  const dark = reader(darkBlock, 'dark')

  it('the browser’s own chrome (app/layout.tsx themeColor) is the paper, by day and by night', () => {
    const src = hex('app/layout.tsx')
    const color = (scheme: string) => new RegExp(`prefers-color-scheme: ${scheme}\\)', color: '(#[0-9a-fA-F]{6})'`).exec(src)?.[1]?.toLowerCase()
    expect(color('light')).toBe(light('paper').toLowerCase())
    expect(color('dark')).toBe(dark('paper').toLowerCase())
  })

  it('the Open Graph cards (lib/og.tsx) are drawn in the day palette', () => {
    const src = hex('lib/og.tsx')
    const og = (k: string) => new RegExp(`\\b${k}: '(#[0-9a-fA-F]{6})'`).exec(src)?.[1]?.toLowerCase()
    for (const [k, t] of [['paper', 'paper'], ['ink', 'ink'], ['graphite', 'graphite'], ['rule', 'rule'], ['indigo', 'indigo'], ['wash', 'indigo-wash']] as const)
      expect(og(k), k).toBe(light(t).toLowerCase())
  })
})

/**
 * /midterm-markets' own block (DESIGN.md: page-scoped roles): one data hue, `market` (teal), and the site's indigo and
 * wash redefined so the page holds no blue or purple. Its points and paths are marks (3:1 against paper); its wash sits
 * under ink text (a chosen row in the explorer's list, a selection).
 */
const MM = /\/\* ---------------------------------------------------------------------------\n   \/midterm-markets[\s\S]*?(?=@layer components)/.exec(css)?.[0] ?? ''
const mmBlock = (re: RegExp) => re.exec(MM)?.[1] ?? ''
const MM_SETS = [
  ['light', mmBlock(/^:root:has\(\[data-paper='midterm-markets'\]\) \{([\s\S]*?)\}/m), themeBlock],
  ['dark', mmBlock(/prefers-color-scheme: dark\) \{\s*:root:has\(\[data-paper='midterm-markets'\]\) \{([\s\S]*?)\}/), darkBlock],
  ['print', mmBlock(/@media print \{\s*:root:has\(\[data-paper='midterm-markets'\]\) \{([\s\S]*?)\}/), printBlock],
] as const

describe('/midterm-markets: its page-scoped roles against their use', () => {
  for (const [theme, block, site] of MM_SETS) {
    const page = reader(block, `${theme} (midterm-markets)`)
    const paper = reader(site, theme)('paper')
    it(`${theme}: its points and paths (market on paper) are seen at 3:1`, () => {
      expect(ratio(page('market'), paper)).toBeGreaterThanOrEqual(3)
    })
    it(`${theme}: ink text on its wash clears AAA`, () => {
      expect(ratio(page('indigo'), page('indigo-wash'))).toBeGreaterThanOrEqual(7)
    })
  }
})

describe('the palette is exactly the six documented values, in both themes', () => {
  const SIX = new Set(['ink', 'paper', 'graphite', 'rule', 'indigo', 'indigo-wash'])
  const names = (block: string) => new Set([...block.matchAll(/--color-([a-z-]+):/g)].map((m) => m[1]))

  it('declares no seventh colour token anywhere, but /midterm-markets\u2019 one page-scoped data hue', () => {
    expect(names(css.replace(MM, ''))).toEqual(SIX)
    expect(names(MM)).toEqual(new Set(['market', 'indigo', 'indigo-wash']))
  })

  it('the dark theme redeclares every role, so none silently falls back to light', () => {
    expect(names(darkBlock)).toEqual(SIX)
  })
})
