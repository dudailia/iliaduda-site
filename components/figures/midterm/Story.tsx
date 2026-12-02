'use client'

import { vtStyle } from '@/components/FigureFrame'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { fade, useStage } from '@/components/stage/useStage'
import { supportsWebGL2, useReducedMotion, whenIdle, saveData } from '@/components/stage/env'
import type { Points } from '@/lib/midterm/derive'
import { STATES, type State } from '@/lib/midterm/layout'
import type { FieldApi, Trails } from './renderer'
import { Overlay, type OverlayData } from './Overlay'
import { Readout } from './Readout'
import { StillField } from './StillField'

/**
 * Fig. 1 of /midterm-markets: a stage that stays on screen while the narration scrolls past it, and a point field on it
 * that the reader's scroll moves from state to state (docs/midterm-markets/PLAN.md §2, and DESIGN.md's rule for this
 * page, "a story the reader scrolls").
 *
 * - The text comes first. The numeral is real text in the first HTML (the page's largest paint), the narration is the
 *   server's, and the stage's code and its points load once the page is idle or the stage is near.
 * - The scroll picks the state; the points get there on springs (renderer.ts). Scrolling back reverses from wherever
 *   they are; a fling goes straight to where it lands. Nothing plays by itself.
 * - Two states follow the scroll continuously: the numeral loosening (in place) and the time scrub of Act 4.
 * - Reduced motion, no WebGL2 or save-data: the same states as still SVG figures from the same layout, crossfaded.
 */

export interface Step {
  readonly state: State
  /** The scrub states take a longer stretch of scroll. */
  readonly tall?: boolean
  readonly body: ReactNode
}

const STATE_INDEX = new Map(STATES.map((s, i) => [s, i]))

export function Story({
  numeral,
  numeralLabel,
  steps,
  overlay,
  pointsUrl,
  trailsUrl,
  caption,
  table,
  toggleLabels,
}: {
  numeral: string
  numeralLabel: string
  steps: readonly Step[]
  overlay: OverlayData
  pointsUrl: string
  trailsUrl: string
  caption: ReactNode
  table: ReactNode
  toggleLabels: readonly [string, string]
}) {
  const reduced = useReducedMotion()
  const [pts, setPts] = useState<Points | null>(null)
  const [state, setState] = useState<State>('numeral')
  const [contestedOnly, setContestedOnly] = useState(false)
  const [settled, setSettled] = useState<State | null>(null)
  /** Which calibration set (all, contested) the points last landed on: the hit ticks wait for their own set. */
  const [settledSet, setSettledSet] = useState<boolean | null>(null)
  const contestedRef = useRef(contestedOnly)
  useEffect(() => {
    contestedRef.current = contestedOnly
  }, [contestedOnly])
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [snap, setSnap] = useState(0)
  const stageRef = useRef<HTMLDivElement>(null)
  const numeralRef = useRef<HTMLParagraphElement>(null)
  const stepsRef = useRef<HTMLDivElement>(null)
  const api = useRef<FieldApi | null>(null)
  const trails = useRef<Trails | null>(null)

  // The points: fetched once the page is idle, or when the stage is a screen away, whichever is first.
  useEffect(() => {
    let done = false
    const get = () => {
      if (done) return
      done = true
      fetch(pointsUrl)
        .then((r) => r.json() as Promise<Points>)
        .then(setPts)
        .catch(() => {})
    }
    const cancel = whenIdle(get)
    return cancel
  }, [pointsUrl])

  // The trails, for Act 4: fetched when the calibration states are reached, before they are needed.
  useEffect(() => {
    if (trails.current || (STATE_INDEX.get(state) ?? 0) < (STATE_INDEX.get('stacks') ?? 3)) return
    fetch(trailsUrl)
      .then((r) => r.json() as Promise<Trails>)
      .then((t) => {
        trails.current = t
        api.current?.setTrails(t)
      })
      .catch(() => {})
  }, [state, trailsUrl])

  useLayoutEffect(() => {
    const el = stageRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      setSize({ w: Math.round(r.width), h: Math.round(r.height) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // The scroll driver: one passive listener, one read a frame. A step is reached when its top crosses the reading line
  // (on a phone, the middle of the room under the stage; on a laptop, 60% down the screen); going back, a step is left
  // only once its top is 6% of a screen below the line, so a reader resting on the boundary never flickers the field.
  useEffect(() => {
    const host = stepsRef.current
    if (!host) return
    const els = [...host.querySelectorAll<HTMLElement>('[data-step]')]
    let raf = 0
    let current = 0
    const line = () => {
      const st = stageRef.current?.getBoundingClientRect()
      const vh = window.innerHeight
      // Stacked (under 64rem, the stage over the text): the middle of the room under the stage. Side by side: 60% down.
      if (st && window.innerWidth < 1024) return st.bottom + (vh - st.bottom) * 0.5
      return vh * 0.6
    }
    const read = () => {
      raf = 0
      const L = line()
      const vh = window.innerHeight
      let idx = 0
      for (let i = 0; i < els.length; i++) if (els[i]!.getBoundingClientRect().top < L) idx = i
      if (idx < current && els[current]!.getBoundingClientRect().top < L + vh * 0.06) idx = current
      current = idx
      const s = els[idx]!.dataset.step as State
      setState(s)
      // Continuous states: how far through its stretch of scroll the reader is.
      const el = els[idx]!
      const r = el.getBoundingClientRect()
      const k = Math.min(1, Math.max(0, (L - r.top) / Math.max(1, r.height)))
      if (s === 'numeral') api.current?.loosen(Math.min(1, k / 0.35))
      if (s === 'time') {
        // Four snapshots, each held for a tenth of the stretch (detents), the three moves between them a fifth each.
        const holds = 0.1
        const move = (1 - 4 * holds) / 3
        let u = 0
        let rest = k
        for (let seg = 0; seg < 3; seg++) {
          if (rest <= holds) break
          rest -= holds
          u = seg + Math.min(1, rest / move)
          if (rest <= move) break
          rest -= move
          u = seg + 1
        }
        api.current?.scrub(u)
        setSnap(Math.round(u))
      }
    }
    // Only while the figure is near the screen: far above or below it, a scroll reads nothing.
    let near = true
    const fig = host.closest('figure')
    const io = fig ? new IntersectionObserver((es) => (near = es.some((e) => e.isIntersecting)), { rootMargin: '100%' }) : null
    if (fig) io!.observe(fig)
    const onScroll = () => {
      if (near && !raf) raf = requestAnimationFrame(read)
    }
    read()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      io?.disconnect()
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
    }
  }, [])

  useEffect(() => {
    api.current?.go(state, { contestedOnly })
  }, [state, contestedOnly])

  // Live only where the field can run: without WebGL2 (or with save-data) the still figure stands in, and its overlay
  // must not wait for a settle that never comes.
  const live = !!pts && !reduced && canGoLive()
  const onSettle = useCallback((s: State) => {
    setSettled(s)
    setSettledSet(contestedRef.current)
  }, [])

  // The calibration step's control, in its own words' place: always in the page's reading and focus order, beside the
  // sentence that explains it; the stage shows what it does.
  const toggle = (
    <div className="mm-toggle" role="radiogroup" aria-label="Which races the calibration counts">
      {toggleLabels.map((label, i) => {
        const on = (i === 1) === contestedOnly
        return (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className="mm-option"
            onClick={() => setContestedOnly(i === 1)}
            onKeyDown={(e) => {
              if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
                e.preventDefault()
                setContestedOnly((v) => !v)
                ;(e.currentTarget.parentElement?.children[i === 0 ? 1 : 0] as HTMLElement | undefined)?.focus()
              }
            }}
          >
            {label}
          </button>
        )
      })}
    </div>
  )

  return (
    <figure
      id="field"
      className="mm-story my-0"
      aria-labelledby="field-title"
      aria-describedby="field-caption"
      data-state={state}
      // The overlay's labels and bands arrive once the points have landed (or at once, where there is no flight).
      data-settled={!live || settled === state ? 'true' : 'false'}
      // The toggle keeps the state: its marks wait for the contracts to re-pack into the chosen set.
      data-bins={!live || settledSet === contestedOnly ? 'true' : 'false'}
    >
      <span id="field-title" className="sr-only">
        Fig. 1. {numeralLabel}
      </span>
      <div className="mm-grid">
        <div className="mm-stage-wrap">
          <div ref={stageRef} className="mm-stage" data-state={state} style={vtStyle('midterm-markets')}>
            <p ref={numeralRef} className="mm-numeral" aria-hidden="true" data-num="numeral" style={{ opacity: state === 'numeral' ? undefined : 0 }}>
              {numeral}
            </p>
            {live ? (
              <Live
                pts={pts}
                api={api}
                trails={trails}
                numeralRef={numeralRef}
                numeral={numeral}
                state={state}
                onSettle={onSettle}
              />
            ) : null}
            {pts && (reduced || !canGoLive()) && state !== 'numeral' && size.w > 0 ? (
              <StillField pts={pts} state={state} w={size.w} h={size.h} contestedOnly={contestedOnly} snap={snap} />
            ) : null}
            {size.w > 0 ? <Overlay data={overlay} state={state} held={live ? settled : null} w={size.w} h={size.h} snap={snap} contestedOnly={contestedOnly} pts={pts} /> : null}
            <Readout data={overlay} state={state} contestedOnly={contestedOnly} snap={snap} reduced={reduced} />
          </div>
        </div>
        <div ref={stepsRef} className="mm-steps">
          {steps.map((s, i) => (
            <div key={i} data-step={s.state} className={`mm-step ${s.tall ? 'mm-step-tall' : ''}`}>
              <div className="mm-step-body">
                {s.body}
                {s.state === 'calibration' ? toggle : null}
              </div>
            </div>
          ))}
        </div>
      </div>
      <figcaption id="field-caption" className="mm-caption text-note mt-6 max-w-[39.2rem] text-graphite">
        {caption}
      </figcaption>
      <div className="sr-only">{table}</div>
    </figure>
  )
}

function canGoLive() {
  if (typeof window === 'undefined') return false
  return supportsWebGL2() && !saveData()
}

/** The live stage: its renderer module loads first, then the stage kit starts it (once visible and idle). */
function Live(props: LiveProps) {
  const [mod, setMod] = useState<typeof import('./renderer') | null>(null)
  useEffect(() => {
    let off = false
    import('./renderer').then(
      (m) => {
        if (!off) setMod(m)
      },
      () => {},
    )
    return () => {
      off = true
    }
  }, [])
  return mod ? <LiveStage {...props} mod={mod} /> : null
}

interface LiveProps {
  pts: Points
  api: { current: FieldApi | null }
  trails: { current: Trails | null }
  numeralRef: { current: HTMLParagraphElement | null }
  numeral: string
  state: State
  onSettle: (s: State) => void
}

function LiveStage({ pts, api, trails, numeralRef, numeral, state, onSettle, mod }: LiveProps & { mod: typeof import('./renderer') }) {
  // The kit keeps the latest of this in a ref and calls it once, when the stage starts.
  const create = (env: Parameters<typeof mod.createField>[0]) => {
    const r = mod.createField(env, pts, api, onSettle)
    if (trails.current) api.current?.setTrails(trails.current)
    return r
  }
  const { box, canvas, live } = useStage(create, { threshold: 0.1, antialias: false })
  // The numeral's glyphs, once the canvas is live and the page's serif is in: the same text, drawn in points.
  useEffect(() => {
    const el = numeralRef.current
    const box = el?.parentElement
    if (!el || !box) return
    let off = false
    const measure = () => {
      if (off || !api.current) return
      const r = el.getBoundingClientRect()
      const b = box.getBoundingClientRect()
      const cs = getComputedStyle(el)
      api.current.setNumeral({ x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height }, numeral, `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`)
    }
    // The renderer exists once the stage has started: measured then, and again whenever the stage changes size.
    const id = setInterval(() => {
      if (api.current) {
        clearInterval(id)
        void document.fonts.ready.then(measure)
      }
    }, 50)
    const ro = new ResizeObserver(() => void document.fonts.ready.then(measure))
    ro.observe(box)
    return () => {
      off = true
      clearInterval(id)
      ro.disconnect()
    }
  }, [numeral, numeralRef, api])
  useEffect(() => {
    if (live) api.current?.go(state)
  }, [live, state, api])
  // Dev and test only (and ?debug=1): the field's rest check (STORYBOARD, Gates 3).
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && !new URLSearchParams(location.search).has('debug')) return
    ;(window as unknown as { __mm?: unknown }).__mm = {
      get settled() {
        return api.current?.settled ?? false
      },
      get live() {
        return !!api.current
      },
      restError: () => api.current?.restError() ?? Infinity,
      sample: (k?: number) => api.current?.sample(k) ?? [],
    }
  }, [api])
  return (
    <div ref={box} className="mm-canvas-box" aria-hidden="true">
      <canvas ref={canvas} className="mm-canvas" style={fade(live)} />
    </div>
  )
}
