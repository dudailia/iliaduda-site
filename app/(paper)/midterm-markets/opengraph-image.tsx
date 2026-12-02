import { ImageResponse } from 'next/og'
import { fonts, OG_SIZE } from '@/lib/og'
import { swarmState } from '@/lib/midterm/layout'
import { pagePoints, title } from '@/lib/midterm/page'
import { PERSON, SITE } from '@/lib/site'

/**
 * /midterm-markets' share card, in the page's own palette (no blue: the house cards' navy and indigo are left out): the
 * site's night, its warm ink, and Fig. 1's swarm across the card in the page's teal, every race at its winner's price on
 * election evening, drawn from the bundle at build time so it can never disagree with the page. The title sits over a
 * dark well, as on the house cards.
 */

export const alt = 'Every race of the 2026 midterms on Polymarket, one point each, at the eventual winner’s price on election evening'
export const size = OG_SIZE
export const contentType = 'image/png'

const NIGHT = '#111316'
const INK = '#e9e6df'
const MUTED = '#9ea3ab'
const TEAL = '#2aa896'

export default async function Image() {
  const pts = pagePoints()
  const { width: W, height: H } = OG_SIZE
  const f = swarmState(pts, W, H).frame
  const dots = []
  for (let i = 0; i < pts.races.n; i++) {
    if (f.a[i]! <= 0) continue
    const r = f.r[i]!
    const filled = f.fill[i]! > 0
    dots.push(
      <div
        key={i}
        style={{
          position: 'absolute',
          left: f.x[i]! - r,
          top: f.y[i]! - r,
          width: r * 2,
          height: r * 2,
          borderRadius: r,
          backgroundColor: filled ? TEAL : 'transparent',
          border: filled ? 'none' : `1px solid ${TEAL}`,
          opacity: 0.55,
        }}
      />,
    )
  }
  const host = SITE.public.replace(/^https?:\/\//, '')
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', backgroundColor: NIGHT, fontFamily: 'Source Serif 4' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, display: 'flex' }}>{dots}</div>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: W,
            height: H,
            display: 'flex',
            backgroundImage: `radial-gradient(ellipse 440px 300px at 50% 50%, ${NIGHT}F2 0%, ${NIGHT}C8 60%, ${NIGHT}00 100%)`,
          }}
        />
        <div style={{ position: 'absolute', left: 260, top: 0, width: 680, height: H, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: INK }}>
          <div style={{ display: 'flex', fontFamily: 'Source Code Pro', fontSize: 22, color: MUTED }}>{`${PERSON.name} · working paper`}</div>
          <div style={{ display: 'flex', fontSize: 48, lineHeight: 1.12, letterSpacing: '-0.015em', marginTop: 22, maxWidth: 640, textWrap: 'balance' }}>{title()}</div>
          <div style={{ display: 'flex', fontFamily: 'Source Code Pro', fontSize: 22, color: TEAL, marginTop: 30 }}>{host}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  )
}
