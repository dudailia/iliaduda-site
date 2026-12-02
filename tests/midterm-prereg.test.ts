import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PREREG_README, preregText } from '@/content/midterm-markets-prereg'

/**
 * The page's pre-registration words are the research README's, exactly (the owner's rule). The README is read from
 * the research checkout (MM_RESEARCH_DIR, or ~/code/midterm-markets); where there is none, as on CI, the check says
 * so and is skipped, and the copy committed here is what the last local run proved.
 */
const DIR = process.env.MM_RESEARCH_DIR ?? join(homedir(), 'code/midterm-markets')
const README = join(DIR, 'README.md')
const has = existsSync(README)

/** The README's paragraph that begins the statement, with its Markdown links and code spans reduced to their text. */
function readmeParagraph(): { text: string; links: string[] } {
  const md = readFileSync(README, 'utf8')
  const para = md.split(/\n\s*\n/).find((p) => p.startsWith('This is a small pre-registered study'))
  if (!para) throw new Error('README has no pre-registration paragraph')
  const links = [...para.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]!)
  const text = para
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s*\n\s*/g, ' ')
    .trim()
  return { text, links }
}

describe('the pre-registration statement', () => {
  it.skipIf(!has)('is the research README’s paragraph, word for word', () => {
    expect(preregText()).toBe(readmeParagraph().text)
  })
  it.skipIf(!has)('links what the README links, on the public repository', () => {
    const want = readmeParagraph().links.map((l) => (l.startsWith('http') ? l : l.replace(/^\.?\//, '')))
    const got = PREREG_README.filter((p) => typeof p !== 'string' && p.href).map((p) => (p as { href: string }).href)
    for (const l of want) expect(got.some((g) => g === l || g.endsWith(`/${l}`)), l).toBe(true)
    for (const g of got) expect(g.startsWith('https://github.com/dudailia/midterm-markets/')).toBe(true)
  })
  it('names the tag the bundle names', () => {
    const b = JSON.parse(readFileSync('public/data/midterm-markets.json', 'utf8')) as { meta: { prereg_tag: string } }
    expect(preregText()).toContain(`tagged ${b.meta.prereg_tag} at commit`)
  })
})
