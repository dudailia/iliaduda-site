import { PageChrome } from '@/components/PageChrome'

/**
 * /midterm-markets: the same chrome as every other paper (components/PageChrome.tsx), without the person's structured
 * data. That data carries the author's job line, and the owner's rule for this paper is that nothing on it, visible
 * or not, names or describes the author's employer (docs/midterm-markets/DECISIONS.md, D46). Its words, card and
 * video say "independent research"; tests/e2e/midterm.spec.ts checks the served HTML.
 */
export default function PaperLayout({ children }: { children: React.ReactNode }) {
  return <PageChrome>{children}</PageChrome>
}
