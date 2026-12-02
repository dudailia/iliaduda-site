import { PageChrome } from '@/components/PageChrome'
import { PersonLd } from '@/components/PersonLd'

/**
 * Every page except home carries the running head. Home has the masthead
 * instead, so it owns its own <main>; the route group keeps that difference in
 * one place rather than in a client-side pathname check. The papers that must
 * not carry the person's structured data (its job line) live in (paper).
 */
export default function PagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageChrome>{children}</PageChrome>
      <PersonLd />
    </>
  )
}
