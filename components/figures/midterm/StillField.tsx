'use client'

import { useMemo } from 'react'
import type { Points } from '@/lib/midterm/derive'
import { settled, size, timeState, type State } from '@/lib/midterm/layout'

/**
 * Fig. 1 without motion: for reduced motion, no WebGL2 or save-data. Each state is the same settled frame the live field
 * rests on (lib/midterm/layout.ts), drawn as SVG circles, so the still figure shows exactly the live one's points and
 * counts (STORYBOARD, Gates 5). States crossfade (240 ms) rather than move.
 */
export function StillField({ pts, state, w, h, contestedOnly }: { pts: Points; state: Exclude<State, never>; w: number; h: number; contestedOnly: boolean }) {
  const frame = useMemo(() => {
    if (state === 'numeral') return null
    if (state === 'time') return timeState(pts, w, h, 3).frame
    return settled(pts, state, w, h, { contestedOnly })
  }, [pts, state, w, h, contestedOnly])
  if (!frame) return null
  const shown: number[] = []
  for (let i = 0; i < size(pts); i++) if (frame.a[i]! > 0) shown.push(i)
  const races = shown.filter((i) => i < pts.races.n).length
  return (
    <svg key={`${state}-${contestedOnly}`} className="mm-still" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" data-n={shown.length} data-races={races} data-contracts={shown.length - races}>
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
}
