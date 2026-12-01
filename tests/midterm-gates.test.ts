import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { FIXTURE, SENTINEL, check, fixtureAllowed, source } from '../lib/midterm/load'
import { validate } from '../lib/midterm/validate'

/**
 * The gates of /midterm-markets (STORYBOARD, Gates), as tests. Each was proved red once on purpose before it was made
 * green (scripts/midterm-gate-proof.sh, and the record in docs/midterm-markets/DECISIONS.md).
 */

const ROOT = process.cwd()
const fixture = () => validate(JSON.parse(readFileSync(join(ROOT, FIXTURE), 'utf8')))

describe('Gate 1: real data only', () => {
  it('reads the fixture only when asked, and never on Vercel', () => {
    expect(fixtureAllowed({ MM_FIXTURE: '1' })).toBe(true)
    expect(fixtureAllowed({})).toBe(false)
    expect(fixtureAllowed({ MM_FIXTURE: '1', VERCEL: '1' })).toBe(false)
    expect(() => source({ MM_FIXTURE: '1', VERCEL: '1' })).toThrow(/Vercel/)
    expect(source({ MM_FIXTURE: '1' }).fixture).toBe(true)
  })

  it('refuses a synthetic bundle anywhere but a fixture build', () => {
    const f = fixture()
    expect(f.meta.synthetic).toBe(true)
    expect(() => check(f, false)).toThrow(/synthetic/)
    expect(() => check({ ...f, meta: { ...f.meta, synthetic: false } }, false)).toThrow(SENTINEL)
    expect(check(f, true)).toBe(f)
  })

  it('a missing bundle fails the build', () => {
    expect(() => source({}, join(ROOT, 'tests'))).toThrow(/missing/)
  })

  it('the bundle in the production path is real', () => {
    if (!existsSync(join(ROOT, 'public/data/midterm-markets.json'))) return
    const b = validate(JSON.parse(readFileSync(join(ROOT, 'public/data/midterm-markets.json'), 'utf8')))
    expect(b.meta.synthetic).toBe(false)
    expect(b.meta.research_commit).not.toContain(SENTINEL)
  })

  it('no page, component, lib or content file imports the fixture', () => {
    const hits: string[] = []
    const walk = (d: string) => {
      for (const n of readdirSync(d)) {
        const p = join(d, n)
        if (statSync(p).isDirectory()) walk(p)
        else if (/\.(ts|tsx|mjs)$/.test(n) && /from\s+['"][^'"]*fixtures|import\(['"][^'"]*fixtures/.test(readFileSync(p, 'utf8'))) hits.push(relative(ROOT, p))
      }
    }
    for (const d of ['app', 'components', 'lib', 'content']) walk(join(ROOT, d))
    expect(hits).toEqual([])
  })
})

// ── Gate 2: no literal numbers in the page's copy ──────────────────────────────────────────────────────────────────

/** The files whose strings a reader sees on /midterm-markets. */
const COPY = [
  'content/midterm-markets.tsx',
  'app/(pages)/midterm-markets/page.tsx',
  'components/figures/midterm/Register.tsx',
  'components/figures/midterm/Readout.tsx',
  'components/figures/midterm/Overlay.tsx',
  'components/figures/midterm/Explorer.tsx',
  'components/figures/midterm/Story.tsx',
  'lib/midterm/page.ts',
]
/** Digits a sentence may hold: years and dates, the snapshot labels, the hypotheses' and figures' names, units. */
const ALLOWED = [/\b20\d\d\b/g, /T[−-]\d+/g, /\bH[1-4]\b/g, /Fig\.\s?\d/g, /\b24-hour\b/g, /\bsha256\b/g]

/** Sentence-like strings in a file: JSX text, and string or template parts with a space and a letter in them. */
export function copyDigits(src: string, file = 'x.tsx'): string[] {
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const out: string[] = []
  const attr = (n: ts.Node) => {
    const p = n.parent
    return p && ts.isJsxAttribute(p) ? p.name.getText(sf) : null
  }
  const visit = (n: ts.Node) => {
    let text: string | null = null
    if (ts.isJsxText(n)) text = n.text
    else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      const a = attr(n)
      const code = a !== null && !['aria-label', 'placeholder', 'title', 'alt'].includes(a)
      if (!code && !ts.isImportDeclaration(n.parent) && / /.test(n.text) && /[a-z]/i.test(n.text)) text = n.text
    }
    if (text) {
      let t = text
      for (const re of ALLOWED) t = t.replace(re, '')
      if (/\d|%/.test(t)) out.push(text.trim().slice(0, 120))
    }
    ts.forEachChild(n, visit)
  }
  visit(sf)
  return out
}

describe('Gate 2: every number in the copy comes from the bundle', () => {
  for (const f of COPY) {
    it(`${f} holds no digit of its own`, () => {
      expect(copyDigits(readFileSync(join(ROOT, f), 'utf8'), f)).toEqual([])
    })
  }
  it('catches a hard-coded percentage and a count', () => {
    expect(copyDigits('const x = <p>The favourite won 95% of races.</p>')).toHaveLength(1)
    expect(copyDigits("const s = 'of the 75 contested races'")).toHaveLength(1)
    expect(copyDigits("const s = `won ${n} of the 2026 races`")).toEqual([])
  })
  it('the copy names no party', () => {
    for (const f of COPY) expect(readFileSync(join(ROOT, f), 'utf8'), f).not.toMatch(/\b(democrat|republican|GOP|blue wave|red wave|red state|blue state)/i)
  })
})

// ── Gate 4: no red, blue or purple on the page ──────────────────────────────────────────────────────────────────────

/** sRGB hex to OKLCH (L, C, h in degrees). */
export function oklch(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const r = lin(((n >> 16) & 255) / 255)
  const g = lin(((n >> 8) & 255) / 255)
  const b = lin((n & 255) / 255)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360]
}

/** Hue ranges that read as red or pink, and as blue, indigo or purple (OKLCH degrees), for any colour with chroma. */
export function banned(hex: string): string | null {
  const [, C, h] = oklch(hex)
  if (C < 0.02) return null
  if (h < 45 || h >= 330) return 'red'
  if (h >= 215 && h < 275) return 'blue'
  if (h >= 275 && h < 330) return 'purple'
  return null
}

/** The page's tokens in each theme: the site's six, overridden by the page's own block. */
function pageTokens(css: string): Record<'light' | 'dark' | 'print', Record<string, string>> {
  const grab = (block: string) => Object.fromEntries([...block.matchAll(/--(color-[a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1]!, m[2]!.toLowerCase()]))
  const theme = grab(/@theme \{([\s\S]*?)\n\}/.exec(css)![1]!)
  const dark = grab(/@media \(prefers-color-scheme: dark\) \{\s*:root \{([\s\S]*?)\}/.exec(css)![1]!)
  const print = grab(/@media print \{\s*:root \{([\s\S]*?)\}/.exec(css)![1]!)
  const page = /:root:has\(\[data-paper='midterm-markets'\]\) \{([\s\S]*?)\}/.exec(css)![1]!
  const pageDark = /@media \(prefers-color-scheme: dark\) \{\s*:root:has\(\[data-paper='midterm-markets'\]\) \{([\s\S]*?)\}/.exec(css)![1]!
  const pagePrint = /@media print \{\s*:root:has\(\[data-paper='midterm-markets'\]\) \{([\s\S]*?)\}/.exec(css)![1]!
  return {
    light: { ...theme, ...grab(page) },
    dark: { ...theme, ...dark, ...grab(page), ...grab(pageDark) },
    print: { ...theme, ...print, ...grab(page), ...grab(pagePrint) },
  }
}

describe('Gate 4: the page holds no red, blue or purple', () => {
  const css = readFileSync(join(ROOT, 'app/globals.css'), 'utf8')
  for (const [theme, tokens] of Object.entries(pageTokens(css))) {
    it(`its ${theme} tokens`, () => {
      const bad = Object.entries(tokens).filter(([, v]) => banned(v)).map(([k, v]) => `${k} ${v} (${banned(v)})`)
      expect(bad).toEqual([])
      expect(tokens['color-market']).toBeDefined()
    })
  }
  it('no colour literal in its components or copy', () => {
    const bad: string[] = []
    for (const f of [...COPY, 'components/figures/midterm/renderer.ts', 'components/figures/midterm/StillField.tsx', 'components/figures/midterm/Num.tsx', 'app/(pages)/midterm-markets/opengraph-image.tsx'])
      for (const m of readFileSync(join(ROOT, f), 'utf8').matchAll(/#[0-9a-f]{6}\b/gi)) if (banned(m[0])) bad.push(`${f} ${m[0]}`)
    expect(bad).toEqual([])
  })
  it('catches the hues it bans', () => {
    expect(banned('#d62728')).toBe('red')
    expect(banned('#1f77b4')).toBe('blue')
    expect(banned('#2f3a8c')).toBe('blue')
    expect(banned('#7b3fa0')).toBe('purple')
    expect(banned('#008573')).toBeNull()
    expect(banned('#5b6068')).toBeNull()
  })
})
