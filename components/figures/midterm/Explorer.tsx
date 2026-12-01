'use client'

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { whenIdle } from '@/components/stage/env'
import type { Points } from '@/lib/midterm/derive'
import { FORMATS } from '@/lib/midterm/format'
import { plot, scale, swarmState } from '@/lib/midterm/layout'

/**
 * Fig. 2: any race, found by name. The map is Fig. 1's swarm at T-0 (the same layout), every race one point, the
 * chosen one full and the rest quiet; the chart is the eventual winner's price on Polymarket from a month out to
 * election evening, the snapshot marked, and the outcome under it. Keyboard first: a combobox (ARIA 1.2) with arrow
 * keys, Enter and Escape, and the map's points as a second way in for a pointer. On a phone it sits in the page
 * (no sheet).
 */

interface Detail {
  readonly id: string
  readonly label: string
  readonly winner: string
  readonly favWon: boolean | null
  readonly group: 'safe' | 'contested' | 'between' | null
  readonly favP: number | null
  readonly winnerP: Readonly<Record<string, number | null>> | null
  readonly path: readonly (readonly [number, number | null])[]
  readonly contracts: readonly { readonly label: string; readonly won: boolean; readonly p: number | null }[]
}

const MAP_H = 200

/** Full state names, so "Ohio" finds "OH Senate". */
const STATE_NAMES: Record<string, string> = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' }
const searchable = (label: string) => {
  const code = /^([A-Z]{2})\b/.exec(label)?.[1]
  return `${label} ${code ? (STATE_NAMES[code] ?? '') : ''}`.toLowerCase()
}
const CHART_H = 180

export function Explorer({
  pointsUrl,
  raceUrl,
  snapshots,
  text,
}: {
  pointsUrl: string
  /** With `{id}` for the race. */
  raceUrl: string
  snapshots: readonly { readonly label: string; readonly t: number }[]
  text: { find: string; placeholder: string; none: string; won: string; favourite: string; safe: string; contested: string; between: string; tie: string; hint: string }
}) {
  const [pts, setPts] = useState<Points | null>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [race, setRace] = useState<number | null>(null)
  const [detail, setDetail] = useState<Detail | null>(null)
  const [width, setWidth] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const listId = useId()

  useEffect(() => {
    const el = box.current
    if (!el) return
    let done = false
    const get = () => {
      if (done) return
      done = true
      fetch(pointsUrl)
        .then((r) => r.json() as Promise<Points>)
        .then((p) => {
          setPts(p)
          // Opens on the clearest miss: the safe race whose favourite lost, with the winner priced lowest.
          let pick = -1
          for (let i = 0; i < p.races.n; i++)
            if (p.races.favWon[i] === 0 && (pick < 0 || p.races.p[3]![i]! < p.races.p[3]![pick]!)) pick = i
          setRace(pick >= 0 ? pick : 0)
        })
        .catch(() => {})
    }
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && get(), { rootMargin: '600px' })
    io.observe(el)
    const cancel = whenIdle(get)
    const ro = new ResizeObserver(() => setWidth(Math.round(el.getBoundingClientRect().width)))
    ro.observe(el)
    return () => {
      io.disconnect()
      cancel()
      ro.disconnect()
    }
  }, [pointsUrl])

  useEffect(() => {
    if (!pts || race == null) return
    let off = false
    fetch(raceUrl.replace('{id}', encodeURIComponent(pts.races.id[race]!)))
      .then((r) => r.json() as Promise<Detail>)
      .then((d) => !off && setDetail(d))
      .catch(() => {})
    return () => {
      off = true
    }
  }, [pts, race, raceUrl])

  const matches = useMemo(() => {
    if (!pts) return []
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const out: number[] = []
    for (let i = 0; i < pts.races.n && out.length < 8; i++) {
      const hay = searchable(pts.races.label[i]!)
      if (words.every((w) => hay.includes(w))) out.push(i)
    }
    return out
  }, [pts, query])

  // Fig. 1's swarm at this width, its plot exactly MAP_H tall less a margin: the stage's own top and bottom room is
  // cut away by the viewBox.
  const frameH = useMemo(() => {
    if (width <= 0) return 0
    const probe = plot(width, 1000)
    return MAP_H - 24 + probe.top + (1000 - probe.bottom)
  }, [width])
  const top = width > 0 ? plot(width, frameH).top - 12 : 0
  const map = useMemo(() => (pts && width > 0 ? swarmState(pts, width, frameH) : null), [pts, width, frameH])

  const choose = (i: number) => {
    setRace(i)
    setQuery(pts?.races.label[i] ?? '')
    setOpen(false)
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) setOpen(true)
      else setActive((a) => Math.min(matches.length - 1, a + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(0, a - 1))
    } else if (e.key === 'Enter') {
      if (open && matches[active] !== undefined) {
        e.preventDefault()
        choose(matches[active]!)
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const onMapPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!map || !pts) return
    const r = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - r.left
    const py = e.clientY - r.top + top
    let best = -1
    let bd = 14 * 14
    for (let i = 0; i < pts.races.n; i++) {
      if (map.frame.a[i]! <= 0) continue
      const d = (map.frame.x[i]! - px) ** 2 + (map.frame.y[i]! - py) ** 2
      if (d < bd) {
        bd = d
        best = i
      }
    }
    if (best >= 0) choose(best)
  }

  return (
    <div ref={box} className="mm-explorer">
      <label className="text-meta font-mono text-graphite" htmlFor={`${listId}-input`}>
        {text.find}
      </label>
      <div className="relative mt-2">
        <input
          id={`${listId}-input`}
          className="mm-search"
          role="combobox"
          aria-expanded={open && matches.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] !== undefined ? `${listId}-${matches[active]}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={text.placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
            setActive(0)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKey}
        />
        {open && matches.length > 0 ? (
          <ul id={listId} role="listbox" className="mm-list">
            {matches.map((i, k) => (
              <li
                key={i}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={k === active}
                className={k === active ? 'mm-list-on' : ''}
                onMouseDown={(e) => {
                  e.preventDefault()
                  choose(i)
                }}
              >
                {pts!.races.label[i]}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {map && pts ? (
        <svg className="mm-map" width={width} height={MAP_H} viewBox={`0 ${top} ${width} ${MAP_H}`} onPointerDown={onMapPointer} role="img" aria-label={text.hint}>
          {Array.from({ length: pts.races.n }, (_, i) => i)
            .filter((i) => map.frame.a[i]! > 0)
            .map((i) => (
              <circle
                key={i}
                cx={map.frame.x[i]}
                cy={map.frame.y[i]}
                r={i === race ? map.radius + 1.5 : map.radius}
                className={`${map.frame.fill[i] ? 'mm-dot' : 'mm-ring'} ${race == null || i === race ? '' : 'mm-quiet'}`}
              />
            ))}
        </svg>
      ) : (
        <div style={{ height: MAP_H }} />
      )}
      <Chart detail={detail} width={width} snapshots={snapshots} text={text} />
    </div>
  )
}

function Chart({ detail, width, snapshots, text }: { detail: Detail | null; width: number; snapshots: readonly { label: string; t: number }[]; text: { won: string; favourite: string; safe: string; contested: string; between: string; tie: string } }) {
  if (!detail || width <= 0) return <div className="mm-chart" style={{ height: CHART_H + 96 }} aria-live="polite" />
  const pl = { left: 44, right: width - 12, top: 12, bottom: CHART_H - 26 }
  const t0 = snapshots[0]!.t
  const t1 = snapshots[3]!.t
  const xt = (t: number) => pl.left + ((t - t0) / (t1 - t0)) * (pl.right - pl.left)
  const yp = scale({ left: pl.bottom, right: pl.top, top: 0, bottom: 0 }, 0, 1)
  let d = ''
  for (const [t, p] of detail.path) {
    if (p == null) continue
    d += `${d ? 'L' : 'M'}${xt(t).toFixed(1)},${yp(p).toFixed(1)}`
  }
  const end = detail.winnerP?.t0 ?? null
  const group = detail.group == null ? text.tie : text[detail.group]
  return (
    <div className="mm-chart" aria-live="polite">
      <p className="text-note mt-5 text-ink">{detail.label}</p>
      <p className="text-meta font-mono text-graphite">
        {group}
        {detail.favP != null ? ` · ${text.favourite} ${FORMATS.cents(detail.favP)}` : ''}
      </p>
      <svg width={width} height={CHART_H} viewBox={`0 0 ${width} ${CHART_H}`} className="mt-2" aria-hidden="true">
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1={pl.left} x2={pl.right} y1={yp(v)} y2={yp(v)} className="mm-rule mm-faint" />
            <text x={pl.left - 6} y={yp(v) + 4} textAnchor="end" className="mm-tick" data-num="axis">
              {v >= 1 ? '$1' : FORMATS.cents(v)}
            </text>
          </g>
        ))}
        {snapshots.map((s, i) => {
          // A label too close to the next one (T-1 beside T-0, a day apart on a month's axis) is left out; its tick stays.
          const next = snapshots[i + 1]
          const crowded = next !== undefined && xt(next.t) - xt(s.t) < 40
          return (
            <g key={s.label}>
              <line x1={xt(s.t)} x2={xt(s.t)} y1={pl.bottom} y2={pl.bottom + 4} className="mm-rule" />
              {crowded ? null : (
                <text x={xt(s.t)} y={CHART_H - 6} textAnchor={i === 0 ? 'start' : i === 3 ? 'end' : 'middle'} className="mm-tick" data-num="snap">
                  {s.label}
                </text>
              )}
            </g>
          )
        })}
        <path d={d} className="mm-path" />
        {end != null ? <circle cx={xt(t1)} cy={yp(end)} r={4} className="mm-dot" /> : null}
      </svg>
      <p className="text-note text-ink">
        {text.won}: {detail.winner}
        {end != null ? <span className="text-graphite"> · {FORMATS.cents(end)}</span> : null}
      </p>
    </div>
  )
}
