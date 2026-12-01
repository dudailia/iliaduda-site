'use client'

import { useEffect, useRef, useState } from 'react'
import { EASE_OUT } from '@/lib/ease'
import { FORMATS, type Format } from '@/lib/midterm/format'
import type { State } from '@/lib/midterm/layout'
import type { OverlayData } from './Overlay'

/**
 * The stage's one live number, top left: what the points in view measure. When it changes it counts to its new value
 * over 900 ms on the strong ease-out and lands exactly on it (lining tabular figures, so nothing shifts while it
 * counts). Under reduced motion it is set at once. Screen readers get the final value only.
 */

interface Reading {
  readonly label: string
  readonly value: number | null
  readonly f: Format
  readonly text?: string
  readonly band?: readonly [number, number]
}

function reading(d: OverlayData, s: State, contestedOnly: boolean, snap: number): Reading | null {
  switch (s) {
    case 'numeral':
      return null
    case 'swarm':
      return { label: 'races with a safe favourite', value: d.safeShare, f: 'pct0' }
    case 'contested':
      return { label: 'favourite won, contested races', value: d.accCon, f: 'pct1', band: d.conCi }
    case 'stacks':
      return { label: 'contracts traded on election eve', value: d.contracts, f: 'int' }
    case 'calibration':
      return { label: contestedOnly ? 'Brier score, contested races' : 'Brier score, all contracts', value: contestedOnly ? d.brierCon : d.brierAll, f: 'brier' }
    case 'time':
      return { label: 'snapshot', value: null, f: 'int', text: `${d.snapshots[snap]?.label ?? ''} · ${d.snapshots[snap]?.date ?? ''}` }
    case 'liquidity':
      return { label: 'contested contracts by last day’s volume; Brier score, lower is better', value: null, f: 'int', text: '' }
  }
}

export function Readout({ data, state, contestedOnly, snap, reduced }: { data: OverlayData; state: State; contestedOnly: boolean; snap: number; reduced: boolean }) {
  const r = reading(data, state, contestedOnly, snap)
  const [shown, setShown] = useState<number | null>(r?.value ?? null)
  const from = useRef<number | null>(r?.value ?? null)
  /** What the number measures: it counts only between two values of one measure; a new measure arrives through a blur. */
  const measure = r ? `${state === 'calibration' ? 'brier' : r.label}|${r.f}` : ''
  const lastMeasure = useRef(measure)
  const raf = useRef(0)
  const target = r?.value ?? null
  useEffect(() => {
    cancelAnimationFrame(raf.current)
    if (target == null) {
      from.current = null
      lastMeasure.current = measure
      return
    }
    const start = lastMeasure.current === measure ? from.current : null
    // The reader's own toggle answers within the interface's 200 ms; the story's own changes count over 900 ms.
    const dur = state === 'calibration' ? 200 : 900
    lastMeasure.current = measure
    if (reduced || start == null || start === target) {
      from.current = target
      raf.current = requestAnimationFrame(() => setShown(target))
      return
    }
    // Timed from the first frame it draws.
    let t0 = -1
    const tick = (now: number) => {
      if (t0 < 0) t0 = now
      const k = Math.min(1, (now - t0) / dur)
      const v = k >= 1 ? target : start + (target - start) * EASE_OUT(k)
      from.current = v
      setShown(v)
      if (k < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [target, reduced, measure, state])

  if (!r) return <div className="mm-readout" aria-hidden="true" />
  const value = r.text ?? (shown == null ? '' : FORMATS[r.f](shown))
  const final = r.text ?? (r.value == null ? '' : FORMATS[r.f](r.value))
  return (
    <div className="mm-readout">
      {/* A new label or measure blurs in (120 ms, 3 px, at full opacity), the house swap for words that change. */}
      <p key={r.label} className="mm-readout-label mm-swap">
        {r.label}
      </p>
      <p key={measure + (r.text ?? '')} className={`mm-readout-value mm-swap ${value ? '' : 'sr-only'}`} data-num="readout">
        <span aria-hidden="true">{value}</span>
        <span className="sr-only">{final}</span>
      </p>
      {r.band ? (
        // The interval as a soft band on a 0–100 meter, the value a tick inside it.
        <div className="mm-meter" aria-hidden="true">
          <span className="mm-meter-band" style={{ left: `${r.band[0] * 100}%`, width: `${(r.band[1] - r.band[0]) * 100}%` }} />
          <span className="mm-meter-tick" style={{ left: `${(r.value ?? 0) * 100}%` }} />
        </div>
      ) : null}
    </div>
  )
}
