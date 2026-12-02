
/**
 * Phrases that are unsupportable anywhere on this site, with the reason each
 * was banned. One list, read by both gates: tests/copy.test.ts scans source
 * with comments stripped, tests/e2e/copy.spec.ts scans what a reader actually
 * receives. They used to keep separate copies, and the rendered-output copy
 * had quietly fallen five patterns behind.
 */
export const FORBIDDEN: readonly (readonly [RegExp, string])[] = [
  [/real money/i, 'not supportable — no project handles customer money'],
  [/real clients/i, 'no customer claims without a source'],
  [/production[- ]grade/i, 'superlative that cannot be defended'],
  [/battle[- ]tested/i, 'superlative that cannot be defended'],
  // Narrowed from /enterprise/ after it flagged "Young Enterprise UK", which is
  // the actual name of the organisation. The ban is on the self-description,
  // not on the word.
  [/\benterprise[-\s](ready|grade|class|scale)\b/i, 'superlative that cannot be defended'],
  [/state street/i, 'removed from the site entirely'],
  [/first real[- ]time/i, 'unsupportable and unfalsifiable'],
  [/1,247/, 'a fixed reference dataset, never an aggregation across firms'],
  [/automated 1099 filing/i, 'there is no IRS e-file integration'],
  [/\bhonest(y|ly)?\b/i, 'the site demonstrates this; it must never announce it'],
  [/\bpassionate\b/i, 'register'],
  [/\bworld[- ]class\b/i, 'superlative'],
  [/\bcutting[- ]edge\b/i, 'superlative'],
  [/\bseamless(ly)?\b/i, 'register'],
  [/\bbest[- ]in[- ]class\b/i, 'superlative'],

  // Positioning (2026-09-24): the site sells its subject at his strongest and
  // never undermines him. Omitting a weakness is allowed; announcing one in
  // these words is not. Truth gates above and below still apply.
  [/no paying customers/i, 'positioning: defensive'],
  [/no longer maintain/i, 'positioning: defensive'],
  [/measures nothing/i, 'positioning: defensive'],
  [/null result/i, 'positioning: a negative result is framed as the measurement it is'],
  [/lying to users/i, 'positioning: defensive'],
  [/declined to build/i, 'positioning: defensive'],
  [/not a forecast/i, 'positioning: defensive'],
  [/\bthin test suite\b|\bthe test suite is thin\b/i, 'positioning: defensive'],
  [/should not pretend/i, 'positioning: defensive'],
  [/flattering version/i, 'positioning: defensive'],

  // cricstate. Part of the design was frozen before the test split was read
  // and part was not, so the stronger word is retracted everywhere.
  [/pre-?registered|pre-?registration/i, 'retracted: the materiality bands were not frozen first'],
  [/93\s?%/, 'retracted pairing with the identity result'],

  // Trading work is described at résumé level only. No performance, no
  // benchmark comparison, no tickers, no internals — ever, on any page.
  [/\bsharpe\b/i, 'no performance metrics for any trading work'],
  // Not followed by a colon, so a WebGL option key (`alpha: false`) is code,
  // not a claim; the word in any sentence is still caught.
  [/\balpha\b(?!\s*:)/i, 'no performance metrics for any trading work'],
  [/\bmax(imum)? drawdown\b/i, 'no performance metrics for any trading work'],
  [/[+−-]\s?\d+(\.\d+)?\s?%\s+(total\s+)?returns?\b/i, 'no returns for any trading work'],
  [/\bvs\.?\s+(the\s+)?S&P|\bS&P\s?500\b/i, 'no strategy-versus-benchmark comparison'],
  [/\b[A-Z]+_[A-Z_]+=|\benv(ironment)? var(iable)?s?\b/, 'no environment settings of any trading work'],

  // No phone number on the site, but the owner's on /cv (ALLOWED_PHONE, below).
  [/\+\d[\d\s().-]{8,}\d|\(\d{3}\)\s?\d{3}[\s.-]\d{4}\b/, 'no phone number on the public site'],
  // The owner's call (2026-09-30): no grade point average anywhere.
  [/\bGPA\b|grade point average/i, 'no GPA on the site'],
]


/**
 * The one phone number the site may show: the owner's, on /cv (and so in the PDF printed from it), and where it is
 * written down (lib/site.ts, as its label and its tel: link). Anywhere else, the phone ban above still fails it.
 */
export const ALLOWED_PHONE = {
  forms: ['(617) 918-3964', '+16179183964'],
  routes: ['/cv'],
  files: ['lib/site.ts'],
} as const

/** The text a ban is checked against, where `where` is a route or a repo-relative file: the allowed number taken out
 *  only where it is allowed. */
export function allowPhone(text: string, where: string): string {
  const here = (ALLOWED_PHONE.routes as readonly string[]).includes(where) || (ALLOWED_PHONE.files as readonly string[]).includes(where)
  return here ? ALLOWED_PHONE.forms.reduce((t, f) => t.split(f).join(''), text) : text
}

/**
 * /midterm-markets is a pre-registered study (its research repository tags the frozen protocol, prereg-v1, before any
 * price was analysed; the pre-registration discloses the blind cache made just before it). The retraction above is
 * cricstate's, so the page may name its own pre-registration, in its own files and on its own route only; anywhere
 * else the ban still fails it.
 */
export const ALLOWED_PREREG = {
  routes: ['/midterm-markets'],
  files: ['app/(paper)/midterm-markets/', 'components/figures/midterm/', 'content/midterm-markets.tsx', 'content/midterm-markets-prereg.ts', 'lib/midterm/'],
} as const

/** The text a ban is checked against: on this paper's own route or files, its pre-registration words taken out. */
export function allowPrereg(text: string, where: string): string {
  const here = (ALLOWED_PREREG.routes as readonly string[]).includes(where) || ALLOWED_PREREG.files.some((f) => where.startsWith(f))
  return here ? text.replace(/pre-?registered|pre-?registration/gi, '') : text
}
