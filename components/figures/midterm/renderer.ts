import { program, type GL } from '@/lib/gl'
import type { Points } from '@/lib/midterm/derive'
import { columnsState, contestedState, liquidityState, size, swarmState, timeState, type Frame, type State } from '@/lib/midterm/layout'
import type { Palette, Renderer, StageEnv } from '@/components/stage/useStage'

/**
 * Fig. 1 of /midterm-markets, drawn: every race and every contract as one instanced quad, each a circle its own
 * fragment shader smooths (no MSAA). The points move on springs between the settled frames lib/midterm/layout.ts lays
 * out, and at rest sit exactly there: once a point is within a twentieth of a pixel of its target and nearly still, it
 * is set to the target, and the frame is drawn no more ('idle').
 *
 * Motion (docs/midterm-markets/PLAN.md §2):
 * - a flight is a critically damped spring (ω 7.5 rad/s, response about 0.84 s), staggered by the target's x (price) over
 *   0.45 s; retargeting mid-flight starts from where each point is, with its velocity, and no new delay;
 * - opacity rides a slower spring when it falls (a leaving point fades as it travels);
 * - the time scrub (Act 4) follows the reader's scroll on a quick spring (ω 20), no stagger;
 * - the thin lane of Act 5 settles once, perpendicular to its axis only (ζ 0.35), so no point's value ever moves;
 * - the numeral loosens in place as the reader starts to scroll (its dots shrink from 0.44 to 0.27 of their pitch).
 */

const OMEGA = 7.5
const OMEGA_FADE = 5.2
const OMEGA_SCRUB = 20
/** The calibration toggle's re-pack: a control's spring (response about 0.45 s, PLAN §2), not the story's flight. */
const OMEGA_TOGGLE = 14
/** The scrub position's own follower: it smooths a wheel's steps; the points then follow it on OMEGA_SCRUB. */
const OMEGA_U = 18
/** A fling across several states retargets only once the scroll has rested on one for this long (seconds). */
const SETTLE_GO = 0.06
const STAGGER = 0.45
/** Trail ghosts per race in Act 4, one every 12 hours behind it. */
const GHOSTS = 6

export interface Trails {
  /** Hours between samples. */
  readonly step_h: number
  /** Unix seconds of the first sample (T-30). */
  readonly t0: number
  /** The four snapshot times, unix seconds. */
  readonly snaps: readonly number[]
  /** Per race, its winner's price path ×1e4, corrected to meet winner_p at each snapshot (D33). */
  readonly paths: readonly (readonly number[])[]
}

export interface FieldApi {
  go(state: State, opts?: { contestedOnly?: boolean }): void
  /** Act 0: how far the numeral has loosened, 0..1. */
  loosen(k: number): void
  /** Act 4: the snapshot position, 0 (T-30) … 3 (T-0), fractional between. */
  scrub(u: number): void
  setTrails(t: Trails): void
  /** Where the HTML numeral sits in the stage (CSS px) and its font, to draw the same glyphs in points. */
  setNumeral(rect: { x: number; y: number; w: number; h: number }, text: string, font: string): void
  readonly settled: boolean
  /** Dev and test only: each drawn point's distance from its layout target, the largest. */
  restError(): number
  /** Dev and test only: a few points' positions and targets, CSS px. */
  sample(k?: number): { i: number; x: number; y: number; tx: number; ty: number }[]
}

const VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aInst; // x, y, r, opacity (CSS px)
layout(location = 2) in float aFill;
uniform vec2 uSize;
uniform float uDpr;
out vec2 vLocal;
out float vR;
out float vA;
out float vFill;
void main() {
  float pad = 1.5 / uDpr;
  float half_ = aInst.z + pad;
  vec2 p = aInst.xy + aCorner * half_;
  vLocal = aCorner * half_;
  vR = aInst.z;
  vA = aInst.w;
  vFill = aFill;
  vec2 clip = p / uSize * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`

const FS = `#version 300 es
precision highp float;
in vec2 vLocal;
in float vR;
in float vA;
in float vFill;
uniform vec3 uColor;
uniform float uDpr;
uniform float uRing;
out vec4 o;
void main() {
  float d = length(vLocal);
  float outer = clamp((vR - d) * uDpr + 0.5, 0.0, 1.0);
  float w = min(uRing, vR * 0.45);
  float inner = clamp((d - (vR - w)) * uDpr + 0.5, 0.0, 1.0);
  float cover = outer * mix(inner, 1.0, vFill) * vA;
  if (cover <= 0.0) discard;
  o = vec4(uColor * cover, cover);
}`

/** Stride of one instance: x, y, r, a, fill. */
const STRIDE = 5

export function createField(env: StageEnv, pts: Points, apiRef: { current: FieldApi | null }, onSettle: (state: State) => void): Renderer {
  const { gl } = env
  const N = size(pts)
  const R = pts.races.n
  const total = N + R * GHOSTS
  const prog = program(gl, VS, FS)
  const vao = gl.createVertexArray()!
  gl.bindVertexArray(vao)
  const quad = gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const inst = gl.createBuffer()!
  const data = new Float32Array(total * STRIDE)
  gl.bindBuffer(gl.ARRAY_BUFFER, inst)
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, STRIDE * 4, 0)
  gl.vertexAttribDivisor(1, 1)
  gl.enableVertexAttribArray(2)
  gl.vertexAttribPointer(2, 1, gl.FLOAT, false, STRIDE * 4, 16)
  gl.vertexAttribDivisor(2, 1)
  gl.bindVertexArray(null)

  // Spring state, per instance and channel.
  const x = new Float64Array(N)
  const y = new Float64Array(N)
  const r = new Float64Array(N)
  const a = new Float64Array(N)
  const vx = new Float64Array(N)
  const vy = new Float64Array(N)
  const vr = new Float64Array(N)
  const va = new Float64Array(N)
  const fill = new Float32Array(N)
  let target: Frame | null = null
  const launch = new Float64Array(N)
  /** Thin-lane points not yet settled by their one perpendicular wobble (Act 5): 1 waiting to land, 2 wobbling. */
  const wobble = new Uint8Array(N)

  let palette: Palette = env.palette
  let color = marketColor(palette)
  let w = 1
  let h = 1
  let dpr = 1
  let now = 0
  let state: State = 'numeral'
  let contestedOnly = false
  let moving = true
  let dirty = true
  let firstDrawn = false
  let loose = 0
  let numeralFrame: Frame | null = null
  let numeralSpec: { rect: { x: number; y: number; w: number; h: number }; text: string; font: string } | null = null
  let pitch = 6
  let trails: Trails | null = null
  let u = 0
  let uTarget = 0
  let vu = 0
  let timeFrames: Frame[] | null = null
  let settledState: State | null = null
  let scrubStale = true
  let timeFlight = false
  /** The current retarget is the reader's toggle, not a change of state: it rides OMEGA_TOGGLE until it lands. */
  let quick = false
  /** A state asked for while the scroll is still passing through: applied once it has rested there (SETTLE_GO). */
  let pending: { s: State; at: number; toggled: boolean } | null = null
  /** The thin lane settles once a visit, not on every return to Act 5. */
  let wobbled = false
  /** Laid-out frames by state and size: a return to a state does not lay it out again. */
  const frames = new Map<string, Frame>()

  /** The numeral's dots: a hexagonal grid inside the glyphs, at the pitch that gives just enough of them. */
  function numeral(): Frame | null {
    if (!numeralSpec) return null
    const { rect, text, font } = numeralSpec
    const k = 2
    const cw = Math.max(1, Math.ceil(rect.w * k))
    const ch = Math.max(1, Math.ceil(rect.h * k))
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(cw, ch) : Object.assign(document.createElement('canvas'), { width: cw, height: ch })
    // Read back once, on the CPU: a GPU-backed 2D canvas would stall the GPU to read its mask.
    const c = cv.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null
    if (!c) return null
    c.scale(k, k)
    c.font = font
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillStyle = '#000'
    c.fillText(text, rect.w / 2, rect.h / 2)
    const mask = c.getImageData(0, 0, cw, ch).data
    const inside = (px: number, py: number) => {
      const ix = Math.round(px * k)
      const iy = Math.round(py * k)
      return ix >= 0 && iy >= 0 && ix < cw && iy < ch && mask[(iy * cw + ix) * 4 + 3]! > 127
    }
    const want = pts.races.favWon.filter((v) => v >= 0).length
    const grid = (s: number) => {
      const out: [number, number][] = []
      const rowH = s * 0.8660254
      for (let row = 0, py = s / 2; py < rect.h; row++, py += rowH)
        for (let px = (row % 2 ? s : s / 2); px < rect.w; px += s) if (inside(px, py)) out.push([px, py])
      return out
    }
    let lo = 1
    let hi = 40
    for (let it = 0; it < 22; it++) {
      const mid = (lo + hi) / 2
      if (grid(mid).length >= want) lo = mid
      else hi = mid
    }
    pitch = lo
    let spots = grid(lo)
    // Thinned evenly to exactly as many dots as races, in reading order.
    if (spots.length > want) {
      const step = spots.length / want
      spots = Array.from({ length: want }, (_, i) => spots[Math.floor(i * step)]!)
    }
    spots.sort((p, q) => p[0] - q[0] || p[1] - q[1])
    // Races in order of the winner's T-0 price, so the numeral's left goes to the low prices: short flights, no crossings.
    const order: number[] = []
    for (let i = 0; i < R; i++) if (pts.races.favWon[i]! >= 0) order.push(i)
    const p3 = pts.races.p[3]!
    order.sort((i, j) => p3[i]! - p3[j]! || i - j)
    const f: Frame = { x: new Float32Array(N), y: new Float32Array(N), r: new Float32Array(N), a: new Float32Array(N), fill: new Float32Array(N) }
    const base = swarmState(pts, w, h).frame
    f.fill.set(base.fill)
    for (let i = 0; i < N; i++) {
      f.x[i] = rect.x + rect.w / 2
      f.y[i] = rect.y + rect.h / 2
      f.r[i] = 0.8
      f.a[i] = 0
    }
    order.forEach((race, n) => {
      const s = spots[n]
      if (!s) return
      f.x[race] = rect.x + s[0]
      f.y[race] = rect.y + s[1]
      f.r[race] = pitch * 0.44
      f.a[race] = 1
    })
    // Contracts wait inside their races.
    for (let j = 0; j < pts.contracts.n; j++) {
      const race = pts.contracts.race[j]!
      f.x[R + j] = f.x[race]!
      f.y[R + j] = f.y[race]!
      f.r[R + j] = f.r[race]! * 0.8
    }
    return f
  }

  function frameFor(s: State): Frame | null {
    if (s !== 'numeral' && s !== 'time') {
      const key = `${s}|${contestedOnly}|${w}|${h}`
      let f = frames.get(key)
      if (!f) {
        f = layoutFor(s)!
        frames.set(key, f)
      }
      return f
    }
    return layoutFor(s)
  }

  function layoutFor(s: State): Frame | null {
    switch (s) {
      case 'numeral':
        return numeralFrame
      case 'swarm':
        return swarmState(pts, w, h).frame
      case 'contested':
        return contestedState(pts, w, h).frame
      case 'stacks':
      case 'calibration': {
        const only = contestedOnly ? (j: number) => pts.races.group[pts.contracts.race[j]!] === 1 : undefined
        return columnsState(pts, w, h, s === 'calibration', only).frame
      }
      case 'time':
        return scrubFrame()
      case 'liquidity':
        return liquidityState(pts, w, h).frame
    }
  }

  /** Act 4 at the current scrub position: races at their winner's price at that time, packing blended between snapshots. */
  function scrubFrame(): Frame {
    if (!timeFrames) timeFrames = [0, 1, 2, 3].map((k) => timeState(pts, w, h, k).frame)
    const k0 = Math.min(2, Math.floor(u))
    const t = u - k0
    const A = timeFrames[k0]!
    const B = timeFrames[k0 + 1]!
    // One frame, reused: the scrub lays out every moving frame, and allocates nothing to do it.
    const f = scrubBuf
    f.fill.set(A.fill)
    const at = trails ? timeAt(u) : 0
    for (let i = 0; i < N; i++) {
      f.y[i] = A.y[i]! + (B.y[i]! - A.y[i]!) * t
      f.r[i] = A.r[i]! + (B.r[i]! - A.r[i]!) * t
      f.a[i] = t < 0.5 ? A.a[i]! : B.a[i]!
      f.x[i] = A.x[i]! + (B.x[i]! - A.x[i]!) * t
    }
    if (trails && t > 0 && t < 1) {
      for (let i = 0; i < R; i++) {
        const v = pathAt(i, at)
        if (v == null) continue
        // The path's price, on the same axis as the snapshot frames (linear between the plot's edges).
        f.x[i] = xOf(v)
      }
    }
    // Contracts stay inside their races.
    for (let j = 0; j < pts.contracts.n; j++) {
      const race = pts.contracts.race[j]!
      f.x[R + j] = f.x[race]!
      f.y[R + j] = f.y[race]!
      f.r[R + j] = f.r[race]! * 0.8
      f.a[R + j] = 0
    }
    return f
  }

  const scrubBuf: Frame = { x: new Float32Array(N), y: new Float32Array(N), r: new Float32Array(N), a: new Float32Array(N), fill: new Float32Array(N) }
  let xOf = (v: number) => v
  function setScale() {
    const narrowW = w < 560
    const left = narrowW ? 30 : 40
    const right = w - (narrowW ? 30 : 40)
    xOf = (v: number) => left + v * (right - left)
  }

  /** Unix time at scrub position u: piecewise linear between the snapshots. */
  function timeAt(uu: number): number {
    const s = trails!.snaps
    const k = Math.min(2, Math.max(0, Math.floor(uu)))
    const t = Math.min(1, Math.max(0, uu - k))
    return s[k]! + (s[k + 1]! - s[k]!) * t
  }

  function pathAt(race: number, t: number): number | null {
    const p = trails!.paths[race]
    if (!p || p.length === 0) return null
    const f = (t - trails!.t0) / (trails!.step_h * 3600)
    const i = Math.max(0, Math.min(p.length - 1, Math.floor(f)))
    const j = Math.min(p.length - 1, i + 1)
    const fr = Math.max(0, Math.min(1, f - i))
    const a0 = p[i]!
    const a1 = p[j]!
    if (a0 < 0 || a1 < 0) return null
    return (a0 + (a1 - a0) * fr) / 10000
  }

  function retarget(next: Frame, stagger: boolean) {
    target = next
    fill.set(next.fill)
    // Stagger by the target's x (its price): the field sweeps left to right. A point already moving keeps going now.
    // Points leaving the frame go first, from the outside in; then the rest sweep in by price.
    const key = (i: number) => (next.a[i]! === 0 && a[i]! > 0.01 ? -1e6 - Math.abs(next.x[i]! - w / 2) : next.x[i]!)
    const order = Array.from({ length: N }, (_, i) => i).sort((i, j) => key(i) - key(j) || i - j)
    order.forEach((i, rank) => {
      // Still means every channel at rest: a point still fading or growing keeps going now, never frozen behind a delay.
      const still =
        Math.abs(vx[i]!) + Math.abs(vy[i]!) < 1 && Math.abs(va[i]!) < 0.05 && Math.abs(vr[i]!) < 0.05 && Math.abs(x[i]! - next.x[i]!) + Math.abs(y[i]! - next.y[i]!) > 0.05
      launch[i] = stagger && still ? now + (STAGGER * rank) / Math.max(1, N - 1) : now
    })
    wobble.fill(0)
    if (state === 'liquidity' && !wobbled) {
      wobbled = true
      for (let j = 0; j < pts.contracts.n; j++) if (pts.contracts.tercile[j] === 1) wobble[R + j] = 1
    }
    moving = true
    dirty = true
    settledState = null
  }

  function place(f: Frame) {
    for (let i = 0; i < N; i++) {
      x[i] = f.x[i]!
      y[i] = f.y[i]!
      r[i] = f.r[i]!
      a[i] = f.a[i]!
      vx[i] = vy[i] = vr[i] = va[i] = 0
    }
    fill.set(f.fill)
    target = f
    dirty = true
  }

  // The critically damped step, closed form, its result in two scalars (no array a point a frame).
  let S0 = 0
  let S1 = 0
  const step = (s: number, v: number, t: number, om: number, dt: number) => {
    const d = s - t
    const e = Math.exp(-om * dt)
    const k = v + om * d
    S0 = t + (d + k * dt) * e
    S1 = (v - om * k * dt) * e
  }

  function advance(dt: number) {
    if (!target) return
    let still = true
    // Into Act 4 the field flies like any other change; once it has landed it follows the scrub on the quick spring.
    const om = state === 'time' && !timeFlight ? OMEGA_SCRUB : quick ? OMEGA_TOGGLE : OMEGA
    for (let i = 0; i < N; i++) {
      if (now < launch[i]!) {
        still = false
        continue
      }
      const T = target
      step(x[i]!, vx[i]!, T.x[i]!, om, dt)
      x[i] = S0
      vx[i] = S1
      if (wobble[i] === 2) {
        // The thin lane's one settle: underdamped, perpendicular to the axis, integrated in small steps.
        const z = 0.35
        const w0 = 15
        const n = 4
        for (let s = 0; s < n; s++) {
          const h4 = dt / n
          vy[i] = vy[i]! + (-2 * z * w0 * vy[i]! - w0 * w0 * (y[i]! - T.y[i]!)) * h4
          y[i] = y[i]! + vy[i]! * h4
        }
        if (Math.abs(y[i]! - T.y[i]!) < 0.04 && Math.abs(vy[i]!) < 0.6) wobble[i] = 0
      } else {
        step(y[i]!, vy[i]!, T.y[i]!, om, dt)
        y[i] = S0
        vy[i] = S1
        if (wobble[i] === 1 && Math.abs(x[i]! - T.x[i]!) + Math.abs(y[i]! - T.y[i]!) < 0.6) {
          wobble[i] = 2
          // Its sign from its index, never from chance: the same settle on every visit.
          vy[i] = (i % 2 ? 1 : -1) * 3 * w0Damped
        }
      }
      const rt = state === 'numeral' ? T.r[i]! * (1 - loose * 0.386) : T.r[i]!
      // The loosen follows the reader's scroll on the scrub's quick spring once a dot has landed in the numeral.
      const landed = state === 'numeral' && Math.abs(x[i]! - T.x[i]!) + Math.abs(y[i]! - T.y[i]!) < 0.5
      step(r[i]!, vr[i]!, rt, landed ? OMEGA_SCRUB : om, dt)
      r[i] = S0
      vr[i] = S1
      step(a[i]!, va[i]!, T.a[i]!, T.a[i]! < a[i]! ? OMEGA_FADE : om, dt)
      a[i] = Math.min(1, Math.max(0, S0))
      va[i] = S1
      // A point fading out is done once it is under 2% (unseen): its tail no longer holds the field from settling.
      const gone = T.a[i]! === 0 && a[i]! < 0.02
      const near =
        (gone ||
          (Math.abs(x[i]! - T.x[i]!) < 0.05 &&
            Math.abs(y[i]! - T.y[i]!) < 0.05 &&
            Math.abs(r[i]! - rt) < 0.02 &&
            Math.abs(a[i]! - T.a[i]!) < 0.004)) &&
        Math.abs(vx[i]!) + Math.abs(vy[i]!) < 1 &&
        wobble[i] === 0
      if (near) {
        // At rest, exactly at its data.
        x[i] = T.x[i]!
        y[i] = T.y[i]!
        r[i] = rt
        a[i] = T.a[i]!
        vx[i] = vy[i] = vr[i] = va[i] = 0
      } else still = false
    }
    if (still) {
      moving = false
      quick = false
      if (state === 'time') timeFlight = false
      if (settledState !== state) {
        settledState = state
        onSettle(state)
        if (state === 'stacks' || state === 'calibration' || state === 'liquidity') warmTime()
      }
    }
  }

  /**
   * Act 4 lays out a swarm at each of its four snapshots (T-0's is Act 1's, already laid out). Done on arrival, the
   * other three took one long frame there (about 140 ms in WebKit), so once the field rests on a neighbouring step
   * they are laid out ahead, one a task, while the reader reads; scrubFrame then finds them in the layout's memo.
   */
  let warmTimer = 0
  let warmed = ''
  function warmTime() {
    const at = `${w}|${h}`
    if (warmTimer || warmed === at) return
    let k = 0
    const next = () => {
      warmTimer = 0
      if (at !== `${w}|${h}`) return
      timeState(pts, w, h, k++)
      if (k < 3) warmTimer = window.setTimeout(next, 80) // snapshots 0–2; 3 is T-0, Act 1's
      else warmed = at
    }
    warmTimer = window.setTimeout(next, 120)
  }
  const w0Damped = 15 * Math.sqrt(1 - 0.35 * 0.35)

  function upload() {
    let o = 0
    for (let i = 0; i < N; i++) {
      data[o++] = x[i]!
      data[o++] = y[i]!
      data[o++] = r[i]!
      data[o++] = a[i]!
      data[o++] = fill[i]!
    }
    let drawn = N
    if (state === 'time' && trails) {
      // Trail ghosts: each race's path over the last three days, one every 12 hours, fading with age.
      const now_ = timeAt(u)
      for (let race = 0; race < R; race++) {
        // Behind the dot as drawn: each ghost keeps its offset from where the path is now, measured from the dot itself.
        const here = pathAt(race, now_)
        const shift = here == null ? 0 : x[race]! - xOf(here)
        for (let g = 1; g <= GHOSTS; g++) {
          const t = Math.max(trails.snaps[0]!, now_ - g * 12 * 3600)
          const v = pathAt(race, t)
          const fade = a[race]! * 0.26 * (1 - g / (GHOSTS + 1)) * (t < now_ - 1 ? 1 : 0)
          data[o++] = v == null ? x[race]! : xOf(v) + shift
          data[o++] = y[race]!
          data[o++] = r[race]! * 0.55
          data[o++] = v == null ? 0 : fade
          data[o++] = 1
          drawn++
        }
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, inst)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, drawn * STRIDE)
    return drawn
  }

  let count = N

  const api: FieldApi = {
    go(s, opts = {}) {
      const toggled = opts.contestedOnly !== undefined && opts.contestedOnly !== contestedOnly
      if (opts.contestedOnly !== undefined) contestedOnly = opts.contestedOnly
      if (s === state && !toggled && !pending) return
      if (s === state && !toggled && pending) {
        pending = null
        return
      }
      // Applied by the next frames once the scroll rests: a fling through four states lays out and flies only the last.
      pending = { s, at: now, toggled }
      moving = true
    },
    loosen(k) {
      const kk = Math.min(1, Math.max(0, k))
      if (Math.abs(kk - loose) < 1e-4) return
      loose = kk
      if (state === 'numeral') {
        moving = true
        settledState = null
      }
    },
    scrub(uu) {
      uTarget = Math.min(3, Math.max(0, uu))
      if (state === 'time') {
        moving = true
        settledState = null
      }
    },
    setTrails(t) {
      trails = t
      scrubStale = true
    },
    setNumeral(rect, text, font) {
      numeralSpec = { rect, text, font }
      numeralFrame = numeral()
      if (state === 'numeral' && numeralFrame) {
        if (!firstDrawn) place(numeralFrame)
        else retarget(numeralFrame, false)
      }
    },
    get settled() {
      return !moving
    },
    restError() {
      if (!target) return Infinity
      let worst = 0
      for (let i = 0; i < N; i++) {
        if (target.a[i]! <= 0) continue
        worst = Math.max(worst, Math.hypot(x[i]! - target.x[i]!, y[i]! - target.y[i]!))
      }
      return worst
    },
    sample(k = 64) {
      const out: { i: number; x: number; y: number; tx: number; ty: number }[] = []
      if (!target) return out
      for (let n = 0; n < k; n++) {
        const i = Math.floor((n * N) / k)
        out.push({ i, x: x[i]!, y: y[i]!, tx: target.x[i]!, ty: target.y[i]! })
      }
      return out
    },
  }
  apiRef.current = api

  return {
    resize(bw, bh, cssW, cssH) {
      gl.viewport(0, 0, bw, bh)
      const changed = Math.abs(cssW - w) > 0.5 || Math.abs(cssH - h) > 0.5
      w = cssW
      h = cssH
      dpr = bw / Math.max(1, cssW)
      setScale()
      if (changed) {
        timeFrames = null
        scrubStale = true
        frames.clear()
        // A resize is not a story: the field is laid out again at once, without flight.
        if (numeralSpec) numeralFrame = numeral()
        const f = frameFor(state)
        if (f) place(f)
        moving = true
      }
      dirty = true
    },
    frame(t, dt) {
      now = t
      if (pending && (now - pending.at >= SETTLE_GO || !firstDrawn || pending.toggled)) {
        const { s, toggled } = pending
        pending = null
        if (s !== state || toggled) {
          quick = toggled && s === state
          state = s
          scrubStale = true
          if (s === 'time') timeFlight = true
          const f = frameFor(s)
          if (f) retarget(f, !toggled)
        }
      }
      if (state === 'time') {
        // The scrub follows the reader's scroll on a quick spring, so a wheel's steps arrive as one motion.
        step(u, vu, uTarget, OMEGA_U, dt)
        const was = u
        u = Math.abs(S0 - uTarget) < 1e-4 && Math.abs(S1) < 1e-3 ? uTarget : S0
        vu = u === uTarget ? 0 : S1
        // Laid out again only when the scrub has moved: at rest, nothing is rebuilt.
        if (u !== was || !target || scrubStale) {
          target = scrubFrame()
          scrubStale = false
          moving = true
        }
      }
      if (!target) {
        if (!firstDrawn) return false
        return 'idle'
      }
      if (moving) advance(dt)
      if (!moving && !dirty && firstDrawn) return 'idle'
      dirty = false
      count = upload()
      const [pr, pg, pb] = palette.paper
      gl.clearColor(pr, pg, pb, 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      prog.use()
      gl.uniform2f(prog.u('uSize'), w, h)
      gl.uniform1f(prog.u('uDpr'), dpr)
      gl.uniform1f(prog.u('uRing'), 1.15)
      gl.uniform3f(prog.u('uColor'), color[0], color[1], color[2])
      gl.bindVertexArray(vao)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)
      gl.bindVertexArray(null)
      firstDrawn = true
      return true
    },
    setPalette(p) {
      palette = p
      color = marketColor(p)
      dirty = true
    },
    calm() {
      return !moving
    },
    dispose() {
      apiRef.current = null
      window.clearTimeout(warmTimer)
      gl.deleteBuffer(quad)
      gl.deleteBuffer(inst)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(prog.program)
    },
  }
}

/** The page's one data hue, read from its token (app/globals.css, --color-market). */
function marketColor(p: Palette): readonly [number, number, number] {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--color-market').trim()
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(v)
  if (!m) return p.ink
  return [Number.parseInt(m[1]!, 16) / 255, Number.parseInt(m[2]!, 16) / 255, Number.parseInt(m[3]!, 16) / 255]
}

export type { GL }
