#!/usr/bin/env node
/**
 * The SYNTHETIC fixture /midterm-markets is built against until the research repo's real bundle lands. It is written to
 * SCHEMA.md exactly (one venue, Polymarket; cross_venue and verdicts.h4 null), with meta.synthetic true, and every
 * number in it is computed from its own contracts by the pre-registration's definitions, so the page's parity tests
 * hold on it as they must on the real bundle. Labels say "Synthetic race"; nothing in it is market data.
 *
 *   node scripts/midterm-markets-fixture.mjs            → tests/fixtures/midterm-markets/{bundle,series}.json
 *   node scripts/midterm-markets-fixture.mjs --stress   → …/stress-{bundle,series}.json, about 6,000 contracts
 *
 * The production build refuses this file (lib/midterm/load.ts): it can only ever be read with MM_FIXTURE=1 outside
 * Vercel.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const stress = process.argv.includes('--stress')
const out = resolve(import.meta.dirname, '..', 'tests', 'fixtures', 'midterm-markets')
const SENTINEL = 'SYNTHETIC-FIXTURE'

// mulberry32: a seeded generator, so the fixture is the same file on every run.
function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const R = rng(stress ? 20261104 : 20261103)
const normal = () => {
  const u = Math.max(1e-12, R())
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * R())
}
const logit = (p) => Math.log(p / (1 - p))
const inv = (x) => 1 / (1 + Math.exp(-x))
const clamp = (p, lo = 0.001, hi = 0.999) => Math.min(hi, Math.max(lo, p))
const r4 = (x) => Math.round(x * 1e4) / 1e4

// Snapshots: T-0 is 2026-11-03 18:00 ET (23:00 UTC; ET is UTC-5 after 1 November).
const T0 = Date.UTC(2026, 10, 3, 23, 0, 0) / 1000
const H = 3600
const SNAP = { t30: T0 - 30 * 24 * H, t7: T0 - 7 * 24 * H, t1: T0 - 24 * H, t0: T0 }
const STEP = 6 * H
const STEPS = (30 * 24) / 6 // 120 steps, 121 points from T-30 to T-0
const iso = (s) => new Date(s * 1000).toISOString().replace('.000Z', 'Z')

// Races: Senate, governor and House seats as a venue might list them; the stress fixture multiplies the House.
const STATES = 'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ')
const races = []
let k = 1
const add = (office, state, district) => {
  const id = `2026-${office}-${state.toLowerCase()}${district == null ? '' : `-${district}`}`
  races.push({ race_id: id, label: `Synthetic race ${String(k).padStart(3, '0')} (${office === 'house' ? 'House' : office === 'senate' ? 'Senate' : 'Governor'})`, office, state, district })
  k++
}
for (let i = 0; i < 35; i++) add('senate', STATES[(i * 7) % 50])
for (let i = 0; i < 36; i++) add('governor', STATES[(i * 11 + 3) % 50])
const house = stress ? 2700 : 260
for (let i = 0; i < house; i++) add('house', STATES[i % 50], 1 + Math.floor(i / 50))

const contracts = []
const series = {}
for (const race of races) {
  // How decided the race was a month out: most are never in doubt.
  const safe = R() < 0.86
  const q30 = safe ? (R() < 0.5 ? 0.92 + R() * 0.075 : 0.005 + R() * 0.075) : 0.18 + R() * 0.64
  const outcomes = R() < 0.08 ? 3 : 2
  // Outcome A's path, a logit random walk; the others share the rest.
  let x = logit(clamp(q30))
  const vol = safe ? 0.018 : 0.1
  const path = [[SNAP.t30, x]]
  for (let s = 1; s <= STEPS; s++) {
    x += vol * normal()
    path.push([SNAP.t30 + s * STEP, x])
  }
  const pA0 = inv(path[STEPS][1])
  // Calibrated by construction: A wins with its own T-0 price.
  const aWins = R() < pA0
  const winnerIdx = aWins ? 0 : 1 + Math.floor(R() * (outcomes - 1))
  const splits = outcomes === 3 ? [0.7, 0.3] : [1]
  const priceOf = (i, pA) => (i === 0 ? pA : (1 - pA) * splits[i - 1] + 0.004)
  const at = (t) => {
    const j = Math.round((t - SNAP.t30) / STEP)
    return inv(path[j][1])
  }
  const volume = Math.exp(Math.log(race.office === 'house' ? 9000 : 60000) + 1.2 * normal())
  for (let i = 0; i < outcomes; i++) {
    const p = {}
    for (const [key, t] of Object.entries(SNAP)) p[key] = r4(clamp(priceOf(i, at(t)), 0.001, 0.999))
    contracts.push({
      id: `polymarket:${race.race_id}-${'abc'[i]}`,
      venue: 'polymarket',
      race_id: race.race_id,
      outcome_label: `Outcome ${'ABC'[i]}`,
      won: i === winnerIdx,
      p,
      stale_s: { t0: Math.round(30 + 1800 * R() ** 3) },
      vol24h_usd: Math.round(volume * (i === 0 ? 1 : 0.6) * 100) / 100,
    })
  }
  const win = (t) => r4(clamp(priceOf(winnerIdx, inv(t)), 0.001, 0.999))
  series[race.race_id] = { winner_outcome_label: `Outcome ${'ABC'[winnerIdx]}`, polymarket: path.map(([t, v]) => [t, win(v)]) }
}

// ── The statistics, by the pre-registration's definitions ─────────────────────────────────────────────────────────
const z = 1.959963984540054
function wilson(k, n) {
  if (n === 0) return [null, null]
  const p = k / n
  const d = 1 + (z * z) / n
  const c = (p + (z * z) / (2 * n)) / d
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d
  return [r4(c - h), r4(c + h)]
}
const byRace = new Map()
for (const c of contracts) {
  if (!byRace.has(c.race_id)) byRace.set(c.race_id, [])
  byRace.get(c.race_id).push(c)
}
function favourite(cs, snap) {
  let best = null
  let tie = false
  for (const c of cs) {
    const v = c.p[snap]
    if (v == null) continue
    if (!best || v > best.p[snap]) {
      best = c
      tie = false
    } else if (v === best.p[snap]) tie = true
  }
  return tie ? null : best
}
const raceRows = races.map((r) => {
  const cs = byRace.get(r.race_id)
  const f = favourite(cs, 't0')
  return {
    race_id: r.race_id,
    label: r.label,
    office: r.office,
    state: r.state,
    district: r.district ?? null,
    venues: ['polymarket'],
    contested_t0: f.p.t0 < 0.85,
    favorite_won_t0: f.won,
    gap_t0: null,
    _safe: f.p.t0 >= 0.9,
    _fav: f.p.t0,
  }
})
const acc = (rows) => {
  const n = rows.length
  const k = rows.filter((r) => r.favorite_won_t0).length
  return { value: r4(k / n), n, ci: wilson(k, n) }
}
const contestedIds = new Set(raceRows.filter((r) => r.contested_t0).map((r) => r.race_id))
const brier = (cs) => ({ value: r4(cs.reduce((s, c) => s + (c.p.t0 - (c.won ? 1 : 0)) ** 2, 0) / cs.length), n: cs.length })
const contestedContracts = contracts.filter((c) => contestedIds.has(c.race_id))

function bins(cs, snap) {
  const out = []
  for (let b = 0; b < 10; b++) {
    const lo = b / 10
    const hi = (b + 1) / 10
    const inBin = cs.filter((c) => c.p[snap] != null && c.p[snap] >= lo && (b === 9 ? c.p[snap] <= hi : c.p[snap] < hi))
    const n = inBin.length
    const wins = inBin.filter((c) => c.won).length
    out.push({
      lo: r4(lo),
      hi: r4(hi),
      n,
      mean_price: n ? r4(inBin.reduce((s, c) => s + c.p[snap], 0) / n) : null,
      hit_rate: n ? r4(wins / n) : null,
      ci: n ? wilson(wins, n) : [null, null],
    })
  }
  return out
}
// Contested at each snapshot, by that snapshot's favourite.
const contestedAt = (snap) => {
  const ids = new Set()
  for (const [id, cs] of byRace) {
    const f = favourite(cs, snap)
    if (f && f.p[snap] < 0.85) ids.add(id)
  }
  return contracts.filter((c) => ids.has(c.race_id))
}
const calibration = {}
for (const snap of ['t0', 't1', 't7', 't30']) calibration[snap] = { all: bins(contracts, snap), contested: bins(contestedAt(snap), snap) }

// Terciles of contested contracts by 24-hour volume.
const sorted = [...contestedContracts].sort((a, b) => a.vol24h_usd - b.vol24h_usd || a.id.localeCompare(b.id))
const third = Math.ceil(sorted.length / 3)
const liquidity = ['thin', 'mid', 'thick'].map((name, i) => {
  const cs = sorted.slice(i * third, (i + 1) * third)
  const fav = cs.filter((c) => c.p.t0 >= 0.5)
  return {
    tercile: name,
    vol_range_usd: [cs[0].vol24h_usd, cs[cs.length - 1].vol24h_usd],
    n: cs.length,
    brier: brier(cs).value,
    accuracy: fav.length ? r4(fav.filter((c) => c.won).length / fav.length) : null,
  }
})

const all = acc(raceRows)
const contested = acc(raceRows.filter((r) => r.contested_t0))
const bundle = {
  meta: {
    synthetic: true,
    generated_at: iso(Date.UTC(2026, 10, 30, 12, 0, 0) / 1000),
    research_commit: SENTINEL,
    prereg_tag: 'prereg-v1',
    data_pulled_at: iso(Date.UTC(2026, 10, 30, 12, 0, 0) / 1000),
    snapshots: { t30: iso(SNAP.t30), t7: iso(SNAP.t7), t1: iso(SNAP.t1), t0: iso(SNAP.t0) },
    venues: [{ id: 'polymarket', label: 'Polymarket', source_url: 'https://example.com/synthetic', coverage_note: 'Synthetic fixture: no exchange.' }],
    counts: { races: races.length, contracts: contracts.length, races_on_both: 0, excluded: 0 },
    press_context: [
      {
        claim_paraphrase: 'A synthetic stand-in for a press claim about market accuracy.',
        source_name: 'Synthetic source',
        url: 'https://example.com/synthetic-press',
        date: '2026-11-05',
      },
    ],
  },
  headline: {
    accuracy_all: all,
    accuracy_contested: contested,
    share_safe: { value: r4(raceRows.filter((r) => r._safe).length / raceRows.length), n: raceRows.length },
    brier_all: brier(contracts),
    brier_contested: brier(contestedContracts),
    brier_coinflip: 0.25,
  },
  calibration,
  liquidity,
  cross_venue: null,
  verdicts: { h1: 'supported', h2: 'inconclusive', h3: 'not_supported', h4: null },
  power: { h2_mde: 0.08, note: 'Synthetic: with this many contested contracts, a miscalibration smaller than the stated size would usually go undetected.' },
  races: raceRows.map(({ _safe: _s, _fav: _f, ...r }) => (void _s, void _f, r)),
  contracts,
}

mkdirSync(out, { recursive: true })
const name = (f) => join(out, stress ? `stress-${f}` : f)
writeFileSync(name('bundle.json'), `${JSON.stringify(bundle)}\n`)
writeFileSync(name('series.json'), `${JSON.stringify({ meta: { synthetic: true, research_commit: SENTINEL, step_hours: 6 }, series })}\n`)
console.log(
  `${stress ? 'stress ' : ''}fixture: ${races.length} races, ${contracts.length} contracts, accuracy ${all.value} (contested ${contested.value}, n ${contested.n}), safe ${bundle.headline.share_safe.value}`,
)
