'use client'

import { memo, useEffect, useMemo, useState } from 'react'
import type { Points } from '@/lib/midterm/derive'
import { settled, size, timeState, type State } from '@/lib/midterm/layout'

/**
 * Fig. 1 without motion: for reduced motion, no WebGL2 or save-data. Each state is the same settled frame the live field
 * rests on (lib/midterm/layout.ts), drawn as SVG circles, so the still figure shows exactly the live one's points and
 * counts (STORYBOARD, Gates 5). Act 4 shows the snapshot the reader has scrolled to, as the rail and readout say.
 *
 * A change of state crossfades where motion is allowed: the frame before stays mounted under the new one (the same
 * element, never remounted, so it never fades itself) until the new one has faded in, then leaves. Under reduced motion
 * the site's guard makes the fade instant, so the still simply changes.
 */
export function StillField({ pts, state, w, h, contestedOnly, snap }: { pts: Points; state: State; w: number; h: number; contestedOnly: boolean; snap: number }) {
  const s = state === 'time' ? Math.max(0, Math.min(3, snap)) : 3
  const frame = useMemo(() => {
    if (state === 'numeral') return null
    if (state === 'time') return timeState(pts, w, h, s).frame
    return settled(pts, state, w, h, { contestedOnly })
  }, [pts, state, w, h, contestedOnly, s])
  const key = `${state}-${contestedOnly}-${state === 'time' ? s : ''}-${w}x${h}`
  type Layer = { key: string; frame: NonNullable<typeof frame> }
  const [cur, setCur] = useState<Layer | null>(frame ? { key, frame } : null)
  const [under, setUnder] = useState<Layer | null>(null)
  // A new frame: the one on screen becomes the layer under it, in the same render (no frame of empty stage).
  if (frame && cur?.key !== key) {
    setUnder(cur)
    setCur({ key, frame })
  }
  useEffect(() => {
    if (!under) return
    const t = setTimeout(() => setUnder(null), 260)
    return () => clearTimeout(t)
  }, [under])
  if (!frame || !cur) return null
  return (
    <>
      {under ? <Still key={under.key} pts={pts} frame={under.frame} w={w} h={h} quiet /> : null}
      <Still key={cur.key} pts={pts} frame={cur.frame} w={w} h={h} />
    </>
  )
}

/** One settled frame as SVG; memoized, so a re-render of the story (a snapshot, a resize) redraws only a frame that changed. */
const Still = memo(function Still({ pts, frame, w, h, quiet = false }: { pts: Points; frame: ReturnType<typeof settled>; w: number; h: number; quiet?: boolean }) {
  const shown: number[] = []
  for (let i = 0; i < size(pts); i++) if (frame.a[i]! > 0) shown.push(i)
  const races = shown.filter((i) => i < pts.races.n).length
  return (
    <svg className={quiet ? 'mm-still mm-still-under' : 'mm-still'} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" data-n={shown.length} data-races={races} data-contracts={shown.length - races}>
      {shown.map((i) => {
        const r = frame.r[i]!
        const filled = frame.fill[i]! > 0
        return (
          <circle
            key={i}
            cx={Math.round(frame.x[i]! * 10) / 10}
            cy={Math.round(frame.y[i]! * 10) / 10}
            r={filled ? r : Math.max(0.5, r - 0.6)}
            className={filled ? 'mm-dot' : 'mm-ring'}
            opacity={frame.a[i]! < 1 ? frame.a[i] : undefined}
          />
        )
      })}
    </svg>
  )
})
