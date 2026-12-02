import { Q, type Points } from './derive'
export { binOf } from './derive'

/**
 * Where every point of Fig. 1 sits in each settled state, in CSS pixels of a stage `w` × `h`. Pure and deterministic:
 * the WebGL renderer flies its points to these, the static SVG figures draw them, and the tests check both against the
 * bundle. At rest the field is exactly this (STORYBOARD, Hard rules: "at rest, data is exact").
 *
 * Instances 0 … R−1 are the races and R … R+C−1 the contracts, one buffer, so a race can split into its contracts
 * (Act 3) and they can fold back into it. x always carries the data (a price, or a price's bin); y is only room: a
 * beeswarm's packing or a column's stacking. A point at opacity 0 waits, unseen, where it will next appear from.
 */

export type State = 'numeral' | 'swarm' | 'contested' | 'stacks' | 'calibration' | 'time' | 'liquidity'
export const STATES: readonly State[] = ['numeral', 'swarm', 'contested', 'stacks', 'calibration', 'time', 'liquidity']

export interface Frame {
  readonly x: Float32Array
  readonly y: Float32Array
  readonly r: Float32Array
  /** Opacity, 0..1. */
  readonly a: Float32Array
  /** 1 a filled point, 0 a ring (a race whose favourite lost; a contract that lost). */
  readonly fill: Float32Array
}

export interface Plot {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

export const narrow = (w: number) => w < 560

/** The plot's box inside the stage: room above for the readout, below for the axis. */
export function plot(w: number, h: number): Plot {
  const n = narrow(w)
  return { left: n ? 30 : 40, right: w - (n ? 30 : 40), top: n ? 104 : 120, bottom: h - (n ? 44 : 52) }
}

/** A domain of prices onto the plot's width. */
export const scale = (pl: Plot, d0: number, d1: number) => (v: number) => pl.left + ((v - d0) / (d1 - d0)) * (pl.right - pl.left)

export const size = (pts: Points) => pts.races.n + pts.contracts.n

function frame(pts: Points): Frame {
  const n = size(pts)
  return { x: new Float32Array(n), y: new Float32Array(n), r: new Float32Array(n), a: new Float32Array(n), fill: new Float32Array(n) }
}

/** Fill: a race is filled when its favourite won (a ring marks a miss); a contract when it won. */
function fills(pts: Points, f: Frame) {
  const R = pts.races.n
  for (let i = 0; i < R; i++) f.fill[i] = pts.races.favWon[i] === 0 ? 0 : 1
  for (let j = 0; j < pts.contracts.n; j++) f.fill[R + j] = pts.contracts.won[j]!
}

/**
 * A beeswarm: each point keeps its x and takes the y nearest the centre line that touches no point already placed.
 * Points are placed in order of x (ties by index), so the packing is the same everywhere. Offsets from the centre.
 *
 * Each placed neighbour within reach blocks an open interval of heights; the intervals are merged, and the point takes
 * 0 if it is free, or else the nearer end of the merged interval that holds 0. O(k log k) a point, so a pile of
 * hundreds of races within a cent of a dollar lays out in milliseconds, not seconds.
 */
export function swarm(xs: ArrayLike<number>, rs: ArrayLike<number>, order: readonly number[], gap = 0.6): Map<number, number> {
  const out = new Map<number, number>()
  const sorted = [...order].sort((a, b) => xs[a]! - xs[b]! || a - b)
  let rmax = 0
  for (const i of sorted) rmax = Math.max(rmax, rs[i]!)
  const px: number[] = []
  const py: number[] = []
  const pr: number[] = []
  let lo = 0
  const iv: [number, number][] = []
  for (const i of sorted) {
    const x = xs[i]!
    const r = rs[i]!
    while (lo < px.length && px[lo]! < x - 2 * rmax - gap) lo++
    iv.length = 0
    for (let k = lo; k < px.length; k++) {
      const d = pr[k]! + r + gap
      const dx = px[k]! - x
      if (Math.abs(dx) >= d) continue
      const dy = Math.sqrt(d * d - dx * dx)
      iv.push([py[k]! - dy, py[k]! + dy])
    }
    let y = 0
    if (iv.length) {
      iv.sort((a, b) => a[0] - b[0])
      // Merge, and find the merged interval that holds 0 (open at both ends: touching is allowed).
      let s0 = iv[0]![0]
      let e0 = iv[0]![1]
      let hold: [number, number] | null = null
      const take = (s: number, e: number) => {
        if (s < 0 && e > 0) hold = [s, e]
      }
      for (let k = 1; k < iv.length; k++) {
        const [s, e] = iv[k]!
        if (s < e0) e0 = Math.max(e0, e)
        else {
          take(s0, e0)
          s0 = s
          e0 = e
        }
      }
      take(s0, e0)
      if (hold) {
        const [s, e] = hold as [number, number]
        y = Math.abs(e) <= Math.abs(s) ? e : s
      }
    }
    px.push(x)
    py.push(y)
    pr.push(r)
    out.set(i, y)
  }
  return out
}

/** The race swarm at one size, domain, snapshot and set, laid out once (a resize lays it out again). */
const memo = new WeakMap<Points, Map<string, { xs: Float32Array; ys: Map<number, number>; r: number }>>()

/** Races at a snapshot's winner price on a domain, at the largest radius (≤ rMax) at which the swarm fits ±half. */
function raceSwarm(pts: Points, sx: (v: number) => number, keep: readonly number[], half: number, rMax: number, snap: number, key: string | null) {
  let m = memo.get(pts)
  if (!m) memo.set(pts, (m = new Map()))
  const hit = key === null ? undefined : m.get(key)
  if (hit) return hit
  const xs = new Float32Array(pts.races.n)
  for (let i = 0; i < pts.races.n; i++) xs[i] = sx(Math.max(0, pts.races.p[snap]![i]!) / Q)
  const lay = (r: number) => {
    const ys = swarm(xs, new Float32Array(pts.races.n).fill(r), keep)
    let worst = 0
    for (const y of ys.values()) worst = Math.max(worst, Math.abs(y))
    return { ys, worst }
  }
  const rMin = 1.3
  let best = lay(rMax)
  let r = rMax
  if (best.worst + rMax > half) {
    // The largest radius that fits, by bisection (packing height grows with the radius).
    let lo = rMin
    let hi = rMax
    best = lay(lo)
    r = lo
    if (best.worst + lo <= half) {
      for (let it = 0; it < 7; it++) {
        const mid = (lo + hi) / 2
        const t = lay(mid)
        if (t.worst + mid <= half) {
          lo = mid
          best = t
          r = mid
        } else hi = mid
      }
    } else {
      // A pile too tall even at the smallest dot (on a phone, the safe races within a cent of a dollar): its heights,
      // which carry no data, are pressed to fit, and the dots overlap into a solid mass. x stays exact.
      const k = (half - r) / best.worst
      for (const [i, y] of best.ys) best.ys.set(i, y * k)
    }
  }
  const out = { xs, ys: best.ys, r }
  if (key !== null) m.set(key, out)
  return out
}

export interface SwarmInfo {
  readonly frame: Frame
  readonly domain: readonly [number, number]
  readonly radius: number
}

const T0 = 3

/** Contracts wait inside their race's point. */
function foldContracts(pts: Points, f: Frame) {
  const R = pts.races.n
  for (let j = 0; j < pts.contracts.n; j++) {
    const race = pts.contracts.race[j]!
    f.x[R + j] = f.x[race]!
    f.y[R + j] = f.y[race]!
    f.r[R + j] = f.r[race]! * 0.8
    f.a[R + j] = 0
  }
}

/**
 * Acts 1 and 4: one point per race at the eventual winner's price at a snapshot (3 = T-0), on a domain. `only` keeps
 * some races in view; the others wait unseen where they would be.
 */
export function swarmState(
  pts: Points,
  w: number,
  h: number,
  opts: { only?: (race: number) => boolean; onlyKey?: string; domain?: readonly [number, number]; snap?: number } = {},
): SwarmInfo {
  const domain = opts.domain ?? [0, 1]
  const snap = opts.snap ?? T0
  const pl = plot(w, h)
  const f = frame(pts)
  fills(pts, f)
  const sx = scale(pl, domain[0], domain[1])
  const keep: number[] = []
  for (let i = 0; i < pts.races.n; i++) if (pts.races.p[snap]![i]! >= 0 && (!opts.only || opts.only(i))) keep.push(i)
  const half = (pl.bottom - pl.top) / 2
  const key = `${w}|${h}|${domain[0]}|${domain[1]}|${snap}|${opts.onlyKey ?? (opts.only ? 'custom' : 'all')}`
  // A set without a name (a one-off filter) is laid out fresh; named sets are kept.
  const { xs, ys, r } = raceSwarm(pts, sx, keep, half, narrow(w) ? 4.4 : 5.4, snap, opts.only && !opts.onlyKey ? null : key)
  const mid = (pl.top + pl.bottom) / 2
  const kept = new Set(keep)
  for (let i = 0; i < pts.races.n; i++) {
    f.x[i] = xs[i]!
    f.y[i] = mid + (ys.get(i) ?? 0)
    f.r[i] = r
    f.a[i] = kept.has(i) ? 1 : 0
  }
  foldContracts(pts, f)
  return { frame: f, domain, radius: r }
}

/** Act 2's domain: the contested and between races' winner prices, rounded out to whole twentieths, at least 0.3 wide. */
export function contestedDomain(pts: Points): [number, number] {
  let lo = 1
  let hi = 0
  for (let i = 0; i < pts.races.n; i++) {
    const g = pts.races.group[i]
    if (g !== 1 && g !== 2) continue
    const v = pts.races.p[T0]![i]! / Q
    if (v < 0) continue
    lo = Math.min(lo, v)
    hi = Math.max(hi, v)
  }
  let d0 = Math.max(0, Math.floor((lo - 0.01) * 20) / 20)
  let d1 = Math.min(1, Math.ceil((hi + 0.01) * 20) / 20)
  if (d1 - d0 < 0.3) {
    const c = (d0 + d1) / 2
    d0 = Math.max(0, c - 0.15)
    d1 = Math.min(1, d0 + 0.3)
  }
  return [d0, d1]
}

/** Act 2: contested races (and, quieter, the between ones) on their own domain. Safe races leave by their own side. */
export function contestedState(pts: Points, w: number, h: number): SwarmInfo {
  const domain = contestedDomain(pts)
  const s = swarmState(pts, w, h, { only: (r) => pts.races.group[r] === 1 || pts.races.group[r] === 2, onlyKey: 'unsafe', domain })
  const pl = plot(w, h)
  for (let i = 0; i < pts.races.n; i++) {
    const g = pts.races.group[i]
    if (g === 2) s.frame.a[i] = 0.32
    if (g === 0 || g === -1) {
      // Out by the side it sits nearer: a favourite that won to the right, an upset to the left.
      const v = Math.max(0, pts.races.p[T0]![i]!) / Q
      s.frame.x[i] = v >= 0.5 ? pl.right + 36 + (v - 0.5) * 80 : pl.left - 36 - (0.5 - v) * 80
      s.frame.a[i] = 0
    }
  }
  foldContracts(pts, s.frame)
  return s
}

export interface ColumnsInfo {
  readonly frame: Frame
  /** Per bin: its contracts (instance indices), won first. */
  readonly bins: readonly (readonly number[])[]
  readonly pitch: number
}

/**
 * Act 3: every contract in ten columns by T-0 price; the races fade where they stand as their contracts come out of
 * them. `unit` false stacks each column by its count from the floor (3a); `unit` true spreads each column's rows over
 * the plot's height, won contracts from the floor, so the filled part's height reads as the bin's hit rate (3b, the
 * exact rate is the overlay's tick). `only` keeps some contracts (those of contested races).
 */
export function columnsState(pts: Points, w: number, h: number, unit: boolean, only?: (contract: number) => boolean): ColumnsInfo {
  const pl = plot(w, h)
  const f = frame(pts)
  fills(pts, f)
  const R = pts.races.n
  const pc = pts.contracts.p[T0]!
  // Races stay where Act 2 left them would be wrong after a scroll back; they fade at their T-0 place.
  const sw = swarmState(pts, w, h)
  for (let i = 0; i < R; i++) {
    f.x[i] = sw.frame.x[i]!
    f.y[i] = sw.frame.y[i]!
    f.r[i] = sw.frame.r[i]!
    f.a[i] = 0
  }
  const bins: number[][] = Array.from({ length: 10 }, () => [])
  for (let j = 0; j < pts.contracts.n; j++) {
    if (pc[j]! < 0 || (only && !only(j))) continue
    bins[pts.contracts.bin[j]!]!.push(R + j)
  }
  for (const b of bins) b.sort((a, c) => f.fill[c]! - f.fill[a]! || pc[a - R]! - pc[c - R]! || a - c)
  const colW = (pl.right - pl.left) / 10
  const inner = colW - (narrow(w) ? 5 : 10)
  const height = pl.bottom - pl.top
  const maxN = Math.max(1, ...bins.map((b) => b.length))
  let pitch = narrow(w) ? 7.5 : 10
  while (pitch > 2.4 && Math.floor(inner / pitch) * Math.floor(height / pitch) < maxN) pitch *= 0.95
  const across = Math.max(1, Math.floor(inner / pitch))
  const r = pitch * 0.4
  const placed = new Uint8Array(size(pts))
  bins.forEach((b, k) => {
    const x0 = pl.left + k * colW + (colW - across * pitch) / 2 + pitch / 2
    const rows = Math.max(1, Math.ceil(b.length / across))
    const step = unit ? height / rows : pitch
    b.forEach((i, n) => {
      const row = Math.floor(n / across)
      f.x[i] = x0 + (n % across) * pitch
      f.y[i] = pl.bottom - step / 2 - row * step
      f.r[i] = unit ? Math.min(r, step * 0.42) : r
      f.a[i] = 1
      placed[i] = 1
    })
  })
  for (let j = 0; j < pts.contracts.n; j++) {
    const i = R + j
    if (placed[i]) continue
    // Left out of the columns (no price, or outside `only`): unseen, at the foot of its own column.
    const v = Math.max(0, pc[j]!) / Q
    f.x[i] = pl.left + (Math.min(9, Math.floor(v * 10)) + 0.5) * colW
    f.y[i] = pl.bottom - r
    f.r[i] = r
    f.a[i] = 0
  }
  return { frame: f, bins, pitch }
}

/** Act 4 at one snapshot (0 t30 … 3 t0): every race at its winner's price then, packed for that snapshot. */
export function timeState(pts: Points, w: number, h: number, snap: number): SwarmInfo {
  return swarmState(pts, w, h, { snap })
}

/** Act 5: contested races' contracts in three lanes by liquidity tercile (thin on top), size by √(24-hour volume). */
export function liquidityState(pts: Points, w: number, h: number): { frame: Frame; lanes: readonly number[]; laneH: number } {
  const pl = plot(w, h)
  const f = frame(pts)
  fills(pts, f)
  const R = pts.races.n
  const sx = scale(pl, 0, 1)
  const laneH = (pl.bottom - pl.top) / 3
  const lanes = [0, 1, 2].map((k) => pl.top + laneH * (k + 0.5))
  let vmax = 1
  for (let j = 0; j < pts.contracts.n; j++) if (pts.contracts.tercile[j]! > 0) vmax = Math.max(vmax, pts.contracts.vol[j]!)
  const rMax = narrow(w) ? 6.5 : 8.5
  const rMin = narrow(w) ? 1.8 : 2.2
  const xs = new Float32Array(size(pts))
  const rs = new Float32Array(size(pts))
  for (let j = 0; j < pts.contracts.n; j++) {
    xs[R + j] = sx(Math.max(0, pts.contracts.p[T0]![j]!) / Q)
    rs[R + j] = rMin + (rMax - rMin) * Math.sqrt(Math.max(0, pts.contracts.vol[j]!) / vmax)
  }
  for (let k = 1; k <= 3; k++) {
    const idx: number[] = []
    for (let j = 0; j < pts.contracts.n; j++) if (pts.contracts.tercile[j] === k) idx.push(R + j)
    let s = 1
    let scaled = rs
    let ys = swarm(xs, scaled, idx)
    for (let tries = 0; tries < 14; tries++) {
      let worst = 0
      for (const i of idx) worst = Math.max(worst, Math.abs(ys.get(i)!) + scaled[i]!)
      if (worst <= laneH / 2 - 3) break
      s *= 0.9
      scaled = rs.map((r) => r * s)
      ys = swarm(xs, scaled, idx)
    }
    for (const i of idx) {
      f.x[i] = xs[i]!
      f.y[i] = lanes[k - 1]! + ys.get(i)!
      f.r[i] = scaled[i]!
      f.a[i] = 1
    }
  }
  // Races fade at their T-0 place; contracts outside the contested races wait inside them.
  const sw = swarmState(pts, w, h)
  for (let i = 0; i < R; i++) {
    f.x[i] = sw.frame.x[i]!
    f.y[i] = sw.frame.y[i]!
    f.r[i] = sw.frame.r[i]!
    f.a[i] = 0
  }
  for (let j = 0; j < pts.contracts.n; j++) {
    if (pts.contracts.tercile[j]! > 0) continue
    const race = pts.contracts.race[j]!
    f.x[R + j] = sw.frame.x[race]!
    f.y[R + j] = sw.frame.y[race]!
    f.r[R + j] = rMin
    f.a[R + j] = 0
  }
  return { frame: f, lanes, laneH }
}

/** The settled frame of a state (the numeral is the renderer's own: its glyphs need the page's font). */
export function settled(pts: Points, state: Exclude<State, 'numeral'>, w: number, h: number, opts: { contestedOnly?: boolean } = {}): Frame {
  switch (state) {
    case 'swarm':
      return swarmState(pts, w, h).frame
    case 'contested':
      return contestedState(pts, w, h).frame
    case 'stacks':
    case 'calibration': {
      const only = opts.contestedOnly ? (j: number) => pts.races.group[pts.contracts.race[j]!] === 1 : undefined
      return columnsState(pts, w, h, state === 'calibration', only).frame
    }
    case 'time':
      return timeState(pts, w, h, T0).frame
    case 'liquidity':
      return liquidityState(pts, w, h).frame
  }
}
