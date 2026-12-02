import { EASE_IN_OUT } from '@/lib/ease'
import { TH, TW } from '@/lib/minis/shape'
import { paint, readShape, type MakeMini } from '../paint'

/**
 * /midterm-markets' miniature: Fig. 1's swarm as the thumbnail draws it, then its second step, the paper's argument in
 * one move. The safe races leave and the ones between safe and contested go faint, so only the contested races are
 * left at full strength; then they come back. The groups are the bundle's (the SVG's data-dots), never read from x.
 *
 * Nine seconds a turn: three at rest on the swarm (the first frame is the thumbnail), 0.6 s out, three on the contested
 * races, 0.6 s back, and a moment's rest before the next.
 */
const CYCLE = 9
const OUT0 = 3
const OUT1 = 3.6
const IN0 = 6.6
const IN1 = 7.2

type G = 'safe' | 'contested' | 'other'
interface Dot {
  x: number
  y: number
  g: G
  ring: boolean
}

/** How far the safe races have gone, 0 (all here) to 1 (gone), at time t of a turn. */
function away(t: number): number {
  const c = t % CYCLE
  if (c < OUT0 || c >= IN1) return 0
  if (c < OUT1) return EASE_IN_OUT((c - OUT0) / (OUT1 - OUT0))
  if (c < IN0) return 1
  return 1 - EASE_IN_OUT((c - IN0) / (IN1 - IN0))
}

export const make: MakeMini = (svg) => {
  // readShape files the dots' indigo paths as claim lines; they are drawn as dots below, so the claim is left empty.
  const sh = { ...readShape(svg), claim: [] }
  const r = Number(svg.dataset.dotR ?? 5)
  const dots: Dot[] = []
  for (const p of svg.querySelectorAll<SVGPathElement>('path[data-dots]')) {
    const g = p.dataset.dots as G
    for (const m of (p.getAttribute('d') ?? '').matchAll(/M(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)) dots.push({ x: Number(m[1]), y: Number(m[2]), g, ring: false })
  }
  for (const c of svg.querySelectorAll<SVGCircleElement>('circle[data-dots]'))
    dots.push({ x: Number(c.getAttribute('cx')), y: Number(c.getAttribute('cy')), g: c.dataset.dots as G, ring: true })
  return {
    ready: () => dots.length > 0,
    atRest: (t) => {
      const c = t % CYCLE
      return c < OUT0 || (c >= OUT1 && c < IN0) || c >= IN1
    },
    draw(g, w, h, t, _dt, pal) {
      paint(g, sh, w, h, pal)
      const sx = w / TW
      const sy = h / TH
      const rad = Math.max(0.6, r * sx)
      const a = away(t)
      const strength: Record<G, number> = { safe: 1 - a, contested: 1, other: 1 - 0.7 * a }
      g.lineWidth = Math.max(0.75, 3 * sx)
      for (const k of ['other', 'safe', 'contested'] as const) {
        if (strength[k] <= 0.01) continue
        g.globalAlpha = strength[k]
        g.fillStyle = pal.indigo
        g.strokeStyle = pal.indigo
        g.beginPath()
        for (const d of dots) {
          if (d.g !== k || d.ring) continue
          g.moveTo(d.x * sx + rad, d.y * sy)
          g.arc(d.x * sx, d.y * sy, rad, 0, Math.PI * 2)
        }
        g.fill()
        g.beginPath()
        const rr = Math.max(0.4, rad - 1.5 * sx)
        for (const d of dots) {
          if (d.g !== k || !d.ring) continue
          g.moveTo(d.x * sx + rr, d.y * sy)
          g.arc(d.x * sx, d.y * sy, rr, 0, Math.PI * 2)
        }
        g.stroke()
      }
      g.globalAlpha = 1
    },
  }
}
