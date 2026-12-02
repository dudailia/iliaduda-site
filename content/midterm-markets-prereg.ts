/**
 * The research repository's pre-registration statement, word for word: the second paragraph of its README at
 * github.com/dudailia/midterm-markets. The owner's rule is that the page says exactly what the README says about the
 * pre-registration, so this file is a quotation, not copy: never edit its words here. Change the README, then copy the
 * paragraph again. tests/midterm-prereg.test.ts compares it with the research checkout's README, and the e2e suite
 * with the page. It is exempt from the no-digits gate (Gate 2) because the README names the tag's commit.
 *
 * Each part is plain text, or text with the link the README gives it (relative links resolved on the public repo;
 * the pre-registration's own file at its tag, since that is the frozen copy). `code` marks the README's code spans.
 */
const REPO = 'https://github.com/dudailia/midterm-markets'

export type PreregPart = string | { readonly text: string; readonly href?: string; readonly code?: boolean }

export const PREREG_README: readonly PreregPart[] = [
  'This is a small pre-registered study on real data. The plan, thresholds and tests in ',
  { text: 'PREREGISTRATION.md', href: `${REPO}/blob/prereg-v1/PREREGISTRATION.md`, code: true },
  ' were committed and tagged ',
  { text: 'prereg-v1', href: `${REPO}/tree/prereg-v1`, code: true },
  ' at commit ',
  { text: '6865964', href: `${REPO}/commit/6865964`, code: true },
  " before any prices were analyzed. Raw price history was downloaded and cached blind before the tag, because Polymarket's fine-grained history expires. While API coverage was being checked, before that download, a few prices for one contract (Ohio Senate) were seen; the pre-registration discloses exactly which. The tag was made locally and became public only when this repo was published, so its timestamp is self-reported. Changes after the tag are in ",
  { text: 'DEVIATIONS.md', href: `${REPO}/blob/main/DEVIATIONS.md`, code: true },
  '.',
]

/** The statement as plain text, as the README reads with its Markdown taken out. */
export const preregText = () => PREREG_README.map((p) => (typeof p === 'string' ? p : p.text)).join('')
