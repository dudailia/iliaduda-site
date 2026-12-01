'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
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
  // The frame before stays under the new one while it fades in (240 ms), so the figure never dips to an empty stage.
  const key = `${state}-${contestedOnly}`
  const [under, setUnder] = useState<{ key: string; frame: NonNullable<typeof frame> } | null>(null)
  const last = useRef<{ key: string; frame: NonNullable<typeof frame> } | null>(null)
  useEffect(() => {
    const prev = last.current
    last.current = frame ? { key, frame } : null
    if (!prev || prev.key === key) return
    const show = requestAnimationFrame(() => setUnder(prev))
    const t = setTimeout(() => setUnder(null), 260)
    return () => {
      cancelAnimationFrame(show)
      clearTimeout(t)
    }
  }, [key, frame])
  if (!frame) return null
  return (
    <>
      {under && under.key !== key ? <Still pts={pts} frame={under.frame} w={w} h={h} k={`under-${under.key}`} quiet /> : null}
      <Still pts={pts} frame={frame} w={w} h={h} k={key} />
    </>
  )
}

function Still({ pts, frame, w, h, k, quiet = false }: { pts: Points; frame: ReturnType<typeof settled>; w: number; h: number; k: string; quiet?: boolean }) {
  const shown: number[] = []
  for (let i = 0; i < size(pts); i++) if (frame.a[i]! > 0) shown.push(i)
  const races = shown.filter((i) => i < pts.races.n).length
  return (
    <svg key={k} className={quiet ? 'mm-still mm-still-under' : 'mm-still'} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" data-n={shown.length} data-races={races} data-contracts={shown.length - races}>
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
