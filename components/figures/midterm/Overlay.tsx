'use client'

import { memo, useMemo } from 'react'
import type { Points } from '@/lib/midterm/derive'
import { FORMATS } from '@/lib/midterm/format'
import { contestedDomain, plot, scale, type State } from '@/lib/midterm/layout'

/**
 * The figure's apparatus over the points, in SVG so its text is crisp and selectable: axes, the safe bands, the
 * calibration diagonal, hit-rate ticks and intervals, the liquidity lanes and the snapshot rail. Each state's parts fade
 * in once its points have landed (after the flight, 700 ms) and out at once when the state changes; the diagonal draws
 * itself in. Numbers here come from the bundle (as props) and are set by lib/midterm/format.ts.
 */

export interface Bin {
  readonly n: number
  readonly mean: number | null
  readonly hit: number | null
  readonly lo: number | null
  readonly hi: number | null
}

export interface OverlayData {
  readonly safeShare: number
  readonly accAll: number
  readonly accCon: number
  readonly conCi: readonly [number, number]
  readonly brierAll: number
  readonly brierCon: number
  readonly brierFlip: number
  readonly contracts: number
  readonly races: number
  readonly calAll: readonly Bin[]
  readonly calCon: readonly Bin[]
  readonly liquidity: readonly { readonly n: number; readonly brier: number }[]
  readonly snapshots: readonly { readonly label: string; readonly date: string }[]
  readonly text: {
    readonly priceAxis: string
    readonly safe: string
    readonly upsets: string
    readonly wonAxis: string
    readonly diagonal: string
    readonly lanes: readonly [string, string, string]
    readonly brier: string
    readonly contractsAxis: string
    readonly contractAxis: string
  }
}

const c = FORMATS.cents

function Axis({ ticks, x, y, title, w }: { ticks: readonly number[]; x: (v: number) => number; y: number; title: string; w: number }) {
  return (
    <g className="mm-axis">
      <line x1={x(ticks[0]!)} x2={x(ticks[ticks.length - 1]!)} y1={y} y2={y} className="mm-rule" />
      {ticks.map((t, i) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={y} y2={y + 4} className="mm-rule" />
          <text x={x(t)} y={y + 16} textAnchor={i === 0 ? 'start' : i === ticks.length - 1 ? 'end' : 'middle'} data-num="axis">
            {t >= 1 ? '$1' : c(t)}
          </text>
        </g>
      ))}
      <text x={w / 2} y={y + 32} textAnchor="middle" className="mm-axis-title">
        {title}
      </text>
    </g>
  )
}

export const Overlay = memo(function Overlay({
  data,
  state,
  held,
  w,
  h,
  snap,
  contestedOnly,
  pts,
}: {
  data: OverlayData
  state: State
  /** The state the points last landed in: a part shown in it and in the new state stays, rather than leaving and returning. */
  held: State | null
  w: number
  h: number
  snap: number
  contestedOnly: boolean
  pts: Points | null
}) {
  const pl = plot(w, h)
  const x01 = scale(pl, 0, 1)
  const narrowW = w < 560
  const on = (s: State | readonly State[]) => {
    const list: readonly State[] = typeof s === 'string' ? [s] : s
    if (!list.includes(state)) return ''
    return held && held !== state && list.includes(held) ? 'mm-on mm-held' : 'mm-on'
  }
  const dom = useMemo(() => (pts ? contestedDomain(pts) : ([0, 1] as const)), [pts])
  const xd = scale(pl, dom[0], dom[1])
  const domTicks: number[] = []
  for (let v = Math.ceil(dom[0] * 10) / 10; v <= dom[1] + 1e-9; v += 0.1) domTicks.push(Math.round(v * 10) / 10)
  const bins = contestedOnly ? data.calCon : data.calAll
  const yHit = (v: number) => pl.bottom - v * (pl.bottom - pl.top)
  const colW = (pl.right - pl.left) / 10
  const laneH = (pl.bottom - pl.top) / 3
  return (
    <svg className="mm-overlay" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {/* Act 1: the safe bands, either end, and the price axis. */}
      <g className={`mm-part ${on('swarm')}`}>
        <rect x={x01(0.9)} y={pl.top - 14} width={pl.right - x01(0.9)} height={pl.bottom - pl.top + 14} className="mm-band" />
        <rect x={pl.left} y={pl.top - 14} width={x01(0.1) - pl.left} height={pl.bottom - pl.top + 14} className="mm-band" />
        <text x={pl.right} y={pl.top - 8} textAnchor="end" className="mm-label">
          {data.text.safe}
        </text>
        <text x={pl.left} y={pl.top - 8} textAnchor="start" className="mm-label">
          {data.text.upsets}
        </text>
      </g>
      <g className={`mm-part ${on(['swarm', 'time'])}`}>
        <Axis ticks={[0, 0.25, 0.5, 0.75, 1]} x={x01} y={pl.bottom + 6} title={data.text.priceAxis} w={w} />
      </g>
      {/* Act 2: the contested domain's axis. */}
      <g className={`mm-part ${on('contested')}`}>
        <Axis ticks={domTicks} x={xd} y={pl.bottom + 6} title={data.text.priceAxis} w={w} />
      </g>
      {/* Act 3: the bins' axis; on 3b the share that won, the diagonal, each bin's rate and interval. */}
      <g className={`mm-part ${on(['stacks', 'calibration'])}`}>
        <Axis ticks={[0, 0.5, 1]} x={x01} y={pl.bottom + 6} title={data.text.contractsAxis} w={w} />
      </g>
      <g className={`mm-part ${on('calibration')}`}>
        <line x1={pl.left} y1={pl.bottom} x2={pl.right} y2={pl.top} className={`mm-diagonal ${state === 'calibration' ? 'mm-drawn' : ''}`} pathLength={1} />
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={pl.left - 4} y={yHit(v) + 4} textAnchor="end" className="mm-tick mm-ytick" data-num="axis">
            {FORMATS.pct0(v)}
          </text>
        ))}
        <text x={pl.left} y={pl.top - 20} className="mm-label">
          {data.text.wonAxis}
        </text>
        {bins.map((b, k) =>
          b.n > 0 && b.mean != null && b.hit != null ? (
            // Keyed by the set: the new set's marks mount hidden and fade in, staggered, once its contracts have re-packed
            // (the figure's data-bins); the old set's leave at once.
            <g key={`${contestedOnly}-${k}`} className="mm-bin" style={{ transitionDelay: `${k * 40}ms` }}>
              {b.lo != null && b.hi != null ? <line x1={x01(b.mean)} x2={x01(b.mean)} y1={yHit(b.lo)} y2={yHit(b.hi)} className="mm-interval" /> : null}
              <line x1={x01(b.mean) - Math.min(9, colW * 0.35)} x2={x01(b.mean) + Math.min(9, colW * 0.35)} y1={yHit(b.hit)} y2={yHit(b.hit)} className="mm-hit" />
            </g>
          ) : null,
        )}
      </g>
      {/* Act 4: the snapshot rail. */}
      <g className={`mm-part ${on('time')}`}>
        {data.snapshots.map((s, i) => {
          const sx = pl.left + ((pl.right - pl.left) * i) / 3
          return (
            <text
              key={s.label}
              x={sx}
              y={pl.top - 20}
              textAnchor={i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}
              className={`mm-snap ${i === snap ? 'mm-snap-on' : ''}`}
              data-num="snap"
            >
              {s.label}
              {narrowW ? null : ` · ${s.date}`}
            </text>
          )
        })}
      </g>
      {/* Act 5: the three lanes, thinnest on top, each with its count and Brier score. */}
      <g className={`mm-part ${on('liquidity')}`}>
        {data.liquidity.map((l, k) => (
          <g key={k}>
            {k > 0 ? <line x1={pl.left} x2={pl.right} y1={pl.top + laneH * k} y2={pl.top + laneH * k} className="mm-rule mm-faint" /> : null}
            <text x={pl.left} y={pl.top + laneH * k + 13} className="mm-label">
              {data.text.lanes[k]}
            </text>
            <text x={pl.right} y={pl.top + laneH * k + 13} textAnchor="end" className="mm-tick" data-num="lane">
              {`n ${FORMATS.int(l.n)} · ${data.text.brier} ${FORMATS.brier(l.brier)}`}
            </text>
          </g>
        ))}
        <Axis ticks={[0, 0.5, 1]} x={x01} y={pl.bottom + 6} title={data.text.contractAxis} w={w} />
      </g>
    </svg>
  )
})
