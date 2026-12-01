# /midterm-markets: the plan

Branch `midterm-markets` (off main `cd6f249`). Written 2026-11-30, 22:40 ET. It covers the brief (B1), STORYBOARD.md, SCHEMA.md and the research kit's PREREGISTRATION.md. Decisions taken without the owner are logged in DECISIONS.md, numbered D1, D2 and so on.

## 0. What the evidence says before designing

**Critique** (impeccable, two isolated assessments plus headless Playwright shots of the live site at 390x844, 768x1024 and 1440x900, both themes; the shots are in the session scratchpad, `shots/`):

- **Best page today:** /market at 1440. One coupled event lands in three views in the same frame, the controls and a status line sit on the first screen, and the page ends on its tests. The home figure is second.
  - Its rail readouts ("10.5743 ± 0.0020 · gap 0.1 SE") show rigour without claiming it.
- **The phone is the weak spot.** No page shows its live figure inside the first 844 px.
  - Home's first screen is a 9-line paragraph, and Fig. 1 starts around y = 790.
  - /market's drama is below the fold.
  - Most readers of this paper arrive on a phone from LinkedIn.
- **/toxic-flow** (read from its branch only) breaks the house rules.
  - About seven self-playing moments, including a 12 px rise-on-scroll for every section.
  - Indigo on a card outside a figure, and red/green roles.
  - About fifteen code names to remember.
  - It ends on sealed cards, a deferral, which is weak by the peak-end rule.
  - This page must not inherit any of that.
- **Detector:** 0 findings on main; the overlay is blocked by CSP (expected).
- **Live checks** on /, /vol-surface, /market and /membrane: 0 console errors, no overflow, CLS ≤ 0.0001. Compressed bytes are 262–310 KB.
- **No pinned or scroll-driven stage exists anywhere in the repo.** DESIGN.md says "scrolling does not finish a story", so this page needs a new written rule (§1.6).

**The bar this page has to clear:**
- Points alive inside the phone's first screen.
- One orchestrated scene, the reader's to drive, with no section reveals.
- The number is a figure, not a hero metric.
- No more than four visible choices at once.
- Venues named in words.
- End on the finding.
- 60 fps on a MacBook, at least 45 fps at 4x throttle.
- Every number traceable to the bundle.

## 1. Design plan (frontend-design, two passes)

### 1.1 Pass one

**Tokens.** Inherit the six roles (`ink #16181c`, `paper #faf9f7`, `graphite #5b6068`, `rule #dedcd7`; night `#e9e6df`, `#111316`, `#9ea3ab`, `#2b2e34`).

**Change, 22:42 (D24):** the study is Polymarket only, so there is one venue and one hue. A two-venue pair (teal plus ochre) had been validated, and the ochre is dropped. The one data role, page-scoped, passes all of the dataviz `validate_palette.js` checks in both themes:

| Role | Day | Night | HSL hue | OKLCH (day) | Use |
|---|---|---|---|---|---|
| `--color-market` (teal) | `#008573` | `#2aa896` | ≈172° | L .54 C .10 h 180 | every contract point, the explorer's price path |

- **Contrast:** ≥ 3:1 against paper and night. Teal sits 35° in OKLCH from the nearest banned range (blue starts at 215°) and has no political meaning.
- **Kalshi** appears only as a cited press source in the context line, never as data.
- **No red, blue or purple anywhere.**
  - The site's `--color-indigo` and `--color-indigo-wash` are redefined on this page only: the indigo becomes `ink`, the wash becomes `#ebe8e1` (night `#26282c`).
  - So `::selection` and the slider track carry no blue (D7).
  - The "claimed value" mark is ink here.
- **Won versus lost uses fill, never hue.** Won: a filled disc at 100%. Lost: a 1 px teal ring around a paper-filled centre, at 70%.
- **Text never wears the data hue.** A small swatch sits beside an ink label.

**Type.** Inherited unchanged: Source Serif 4 (prose and numerals) and Source Code Pro (data labels only). The Act 0 numeral is Source Serif 4 at 600 with lining tabular figures and optical sizing at display. Its size fits the stage (about 230 px tall on a phone). It is not a new face or weight.

**Layout concept.** A paper whose Fig. 1 is a pinned stage that holds the whole story, narrated in short steps. Left-aligned, ragged right.

Phone, 390x844 (design target):

```
running head (scrolls away)
h1 + byline
┌──────── sticky stage 4:5 ────────┐  height = min(125vw, 64svh), top 0
│ readout (serif, ink)       Fig. 1│  readout = the act's live number
│                                  │
│          point field             │
│                                  │
│ axis labels (mono, graphite)     │
└──────────────────────────────────┘
 narration step (serif 17 px), one per act, ~70svh of scroll each
```

Laptop, ≥ 64rem, 1440x900:

```
            ┌ rail 15rem ┐ gutter ┌──────── measure + extra, 52rem ─────────┐
 h1/byline              │        │ title                                   │
 narration steps scroll │        │ ┌──────── sticky stage 52rem × 78svh ──┐│
 in the rail column,    │        │ │ readout                      Fig. 1   ││
 widened to 19rem for   │        │ │           point field                 ││
 the story section      │        │ │ axis                                  ││
                        │        │ └───────────────────────────────────────┘│
```

Narration sits on the left in the rail (left-aligned prose, body-small), and the stage sticks on the right. After Act 5 the stage unpins. The explorer, conclusion cards and method return to the house grid: rail plus 44.375rem measure.

**Principles.**
1. **The point is the only ornament.** Everything else is the house paper.
2. **Stipple, not particles.** The points are engraving dots, like a broadsheet stipple portrait.
   - Even Poisson-disk spacing.
   - No additive blending, no glow, no sparkle, no idle drift.
   - This is the defence against "crypto particle text".
3. **At rest, exact.** A settled frame is a chart you could print.
4. **The reader's scroll picks the state. The points choose how to get there:** springs with mass, staggered by price.
5. **Words carry the meaning, points carry the evidence.** Every claim has its number beside it, rendered through `<Num>`.

### 1.2 Check against generic defaults, and what was revised

- **Warm paper, a serif and an orange accent** (default 1). The paper and serif are the site's pinned identity (the brief wins).
  - *Revision:* the one data hue is a cool teal, not a warm accent. It is never on a heading, link or control. It is the colour of evidence only, the role indigo plays elsewhere on the site.
- **Hairline broadsheet, mono labels, middle-dot meta lines** (default 3 and 5). These are pinned by DESIGN.md (inherited).
  - *Revision:* no eyebrows, no "01 / 02" act numbering on the page. Acts are internal names; the page shows only "Fig. 1" and plain narration.
- **Big number, small label, supporting stats** (the hero-metric default). The storyboard wants a big number, and DESIGN.md bans hero-metric blocks.
  - *Revision:* the number is the first state of Fig. 1 (a figure with a caption, source and table). It is made of the evidence itself, with no tile, gradient or stat row.
- **Particle-text dissolve** (a generic WebGL trope).
  - *Revision:* points sit on a stipple grid inside the glyph with no jitter. The dissolve is a 1-D optimal-transport assignment, so points in the numeral's left half go to the low prices. Each flight is short, and they never cross needlessly.
- **Fade-up on every section** (default motion). Banned: narration scrolls natively and nothing reveals.

### 1.3 Signature

One orchestrated scene, Fig. 1. It is the page's one moment per DESIGN.md, but driven by the reader's scroll rather than played once (D19).

### 1.4 Copy rules

- Plain English, sentence case, no em dashes, no marketing words.
- Every figure is `<Num k="headline.accuracy_all.value" f="pct0"/>`.
- No party words.
- Outcomes keep the venue's own labels.
- "Pre-registered" only once the tag is verified on the public remote, using the toxic-flow pattern (D21).
- The title is TODO until the results are known. The working title is a template filled from the bundle (D17).

### 1.5 DESIGN.md additions (made in the build)

- Venue roles, page-scoped.
- The indigo override on this page.
- The scroll-story rule (§1.6).
- The numeral-as-Fig.-1 exception.

### 1.6 The new written rule: "A story the reader scrolls"

On /midterm-markets, scroll position selects the figure's state.

- Each change of state plays on springs, from wherever the points are.
- Scrolling back reverses it from where it stands.
- A fling to a later state goes there directly, with no queue.
- Nothing plays without the reader's scroll, except holding still.
- Reduced motion crossfades between settled states (240 ms).

## 2. The storyboard, refined act by act

**Shared motion vocabulary** (named with animation-vocabulary, decided with emil-design-eng and apple-design):

- **Point flight:** an *Interpolation* on a critically damped *Spring* (ζ 1.0, ω 7.5 rad/s, so response ≈ 0.84 s). A 300 px move is within 0.5 px by 1.19 s. *Stagger* by data rank (price), 0.45 s across the set. *Interruptible*: retargets start from the presentation value and carry velocity.
- **Exit:** *Translate* outward along the point's own side, plus a *Fade out*. The same spring, plus opacity on `EASE_IN_OUT (0.77,0,0.175,1)` over the last 40% of the flight.
- **Axis change:** *Layout animation* of the scale domain on `EASE_IN_OUT`, 900 ms. Points are bound to the moving scale, so they stay exact on their value in every frame. Tick labels *Crossfade* through a 2 px *Blur*, 120 ms each way (the house blur swap).
- **Number change:** *Number ticker*, *Tabular numbers*, 900 ms on `EASE_OUT (0.23,1,0.32,1)`, landing on the exact value.
- **Bands, intervals and diagonals:** *Reveal* or *Line drawing*, 600 ms on `EASE_IN_OUT`. Bars *Fade in* over 240 ms `EASE_OUT`, with a 40 ms *Stagger* by bin.
- **Reduced motion:** a *Crossfade* between settled frames, 240 ms (FADE_MS).

| Act | On screen | What moves | Named motion · timing | Driven by |
|---|---|---|---|---|
| 0 The number | The numeral `headline.accuracy_all` as HTML text (the LCP), then the same glyphs as N contract points stippled in. Press line with links from `meta.press_context`. | Text gives way to points: the canvas *Crossfades* in over the text, 180 ms `EASE_OUT`, exactly registered. "Loosen": per-point radius shrinks from 0.92 to 0.55 of the glyph pitch, so the solid letterform reveals its dots (*Anticipation*, an in-place *Scale*). | Loosen is *Scroll-driven* (0–35% of the Act 0 track; in place, safe to scrub). Hold until then: no autoplay. | Scroll position |
| 1 Most races weren't races | A beeswarm on one axis, 0 to 100: one point per race (the winner's Polymarket contract at T-0). Soft bands at ≥ 90 ("safe, favourite won") and ≤ 10 ("safe, upset"). Count `headline.share_safe`. | The numeral dissolves. Points fly to (price, packed y). Losing contracts converge on their race's winner and fade into it (*Shared element transition*), so N points become one per race and venue. | *Spring* flight with a 0.45 s *Stagger* by price; bands *Reveal* 600 ms after landing; count *Number ticker*. About 1.6 s in all. | Triggered when the step text crosses 60% of the viewport (back at 40%, as hysteresis) |
| 2 Remove the easy ones | Contested race-venues only. The between-group (0.85–0.90) stays at 30% opacity, labelled. | Safe points exit to their own edge. The axis rescales to the contested range. Survivors re-pack with more room ("breathe"). Accuracy re-counts to `accuracy_contested`; its Wilson interval appears as a soft band on a 0–100 meter under the readout. | *Translate* plus *Fade out* exits (spring, 0.3 s stagger from the outside in); domain *Layout animation* 900 ms; re-pack *Spring*; *Number ticker*; band *Reveal* 320 ms. | Triggered |
| 3 Calibration | Ten bins. **3a:** contract stacks by count (all contracts; losers re-emerge from their winners). **3b:** unit columns; filled (won) points pack from the bottom, so the filled height is the hit rate; ink ticks at (`mean_price`, `hit_rate`); the diagonal; Wilson bars. A toggle (All / Contested) switches between `calibration.t0.all` and `contested`. | 3a: points fall into columns. 3b: columns normalise, the diagonal draws, Wilson bars appear. Toggle: excluded points fade, columns re-pack. | 3a *Spring* (x and y as independent springs), *Stagger* by bin; 3b *Layout animation* plus *Line drawing* 600 ms, bars *Fade in* staggered 40 ms. Toggle: the reader's action, a spring with response 0.45 s; the label swaps instantly. | Triggered: 3a, then 3b at a second step |
| 4 Time | Winner per race and venue again. A snapshot rail: T-30 · T-7 · T-1 · T-0 with dates from `meta.snapshots`. | Points move along the axis as the reader scrolls from T-30 to T-0. Short trails show each point's last three days of its real path (12 h steps, from the series), 1 px at ≤ 25% alpha, fading with age. | *Scroll-driven animation* (scrubbed), with *detents*: each snapshot holds for 12% of the track, so a resting reader sees exact snapshot data. A light follower (ω 18) absorbs wheel steps. | Scroll position, scrubbed |
| 5 Thin markets | Contested contracts in three lanes (thin / mid / thick), x = p(T-0), radius ∝ √(24 h volume). Readouts per lane: n, Brier, accuracy from `liquidity`. | Radii grow or shrink to volume; lanes separate. The thin lane settles on an underdamped spring *perpendicular to the axis only* (ζ 0.35, ≤ 3 px, < 0.1 px by 0.7 s), so it reads "unsettled" while x never leaves its value. Once, on arrival. | *Scale* spring, lane *Layout animation*, thin-lane *Spring* with low damping (replaces the storyboard's "tremble", see §2.1). Readouts *Fade in*, 60 ms stagger. | Triggered |
| 6 Explorer | The stage unpins (the sticky region ends; native scroll). Field: the T-0 winner beeswarm as a map. A combobox searches races. The chart shows one price path per race, the eventual winner's on Polymarket (a teal line), with T-0 marked and the outcome shown. | Selecting: other points fade to 22% over 200 ms `EASE_OUT`; the race's points stay full. Chart *Crossfade* 180 ms. Hovering or tapping a point reads its race (picking is exact because positions at rest are exact). | Interface motion only, ≤ 200 ms. | The reader |
| Cards | H1–H3: supported / not supported / inconclusive (low power), sealed or open as `verdicts` says. H4 (cross-venue) was dropped with Kalshi; no H4 slot is rendered. If a later bundle carries `verdicts.h4` and `cross_venue`, the paragraph renders; otherwise nothing does. | Nothing. | No motion. | |
| Method | Prose: the tag link, exclusions with counts, the power note beside H2, Polymarket coverage (`meta.venues[0].coverage_note`). | Nothing. | | |

**Interruption, flings and resize** (apple-design §3, emil-design-eng):
- Every retarget samples the analytic spring on the CPU (position and velocity at `now`) and becomes the new start: one 48 KB buffer write, no jump.
- A fling past several acts targets the last one directly.
- Resize re-lays out at once, without animation; a resize isn't a story.
- Off screen or in a hidden tab, the scene pauses (useStage).

**390x844 frames** (stage 390x487, the 4:5 capture frame; narration below):

```
ACT 0                              ACT 1                              ACT 2
┌──────────────────────────────┐  ┌──────────────────────────────┐  ┌──────────────────────────────┐
│ [h1: working title]          │  │ <Num share_safe> safe   Fig.1│  │ <Num acc_contested>      Fig.1│
│ byline · Nov 2026            │  │                              │  │ ├──[▒▒▒|▒▒]────────┤ 0..100   │
│┌────────────────────────────┐│  │                         ░░▓▓ │  │                              │
││ ░▓▓▓▓░ ░▓▓▓▓░   ▓░ ░▓      ││  │                         ▓▓▓▓ │  │    ·  ··  · ·· ·  ·  ·       │
││ ▓░  ░▓ ▓░  ░▓   ░░▓░       ││  │▓                        ▓▓▓▓ │  │  · ·· ··· ·· ··· ·· · ·      │
││ ░▓▓▓▓▓ ░▓▓▓▓░  ░▓░░        ││  │▓·   ·  ·· ·  ·  · ·  ·· ▓▓▓▓ │  │ ·· ·· ·· ··· ··· ··· ··      │
││     ▓░ ▓░  ░▓ ░▓░ ▓░       ││  │▓                        ▓▓▓▓ │  │  · ·· ··· ·· ··· ·· · ·      │
││ ░▓▓▓▓░ ░▓▓▓▓░ ▓░  ░▓       ││  │ upset │            │ safe    │  │                              │
││ Fig. 1 · <Num> contracts   ││  │ 0    25    50    75    100   │  │ 10   30   50   70   90  ←zoom│
│└────────────────────────────┘│  └──────────────────────────────┘  └──────────────────────────────┘
│ The press reported … (link)  │   Most races were never in doubt…   Take the safe races out …

ACT 3b                             ACT 4                              ACT 5
┌──────────────────────────────┐  ┌──────────────────────────────┐  ┌──────────────────────────────┐
│ won share   [All|Contested]  │  │ T-30  T-7  T-1  [T-0]   Fig.1│  │ thin  <Num n> · Brier <Num>  │
│ 1 ┤            ╱ ▓▓          │  │                              │  │  ·  ·   ·  · ·  ·   ·  ·     │
│   ┤          ╱▓▓ ▓▓          │  │    ·─·  ··─  ─·  ·─·         │  │ mid   <Num n> · Brier <Num>  │
│   ┤       ╱ ▓▓▓▓ ▓▓  …       │  │  ·─  ─·· ·─·  ··─ ─·         │  │  ●  ● ●  ●   ●  ● ●          │
│   ┤    ╱ ▓▓ ▓▓▓▓ ▓▓          │  │    ─·  ·─ ·─··  ─·           │  │ thick <Num n> · Brier <Num>  │
│   ┤ ╱ ▓▓▓ ▓▓ ▓▓▓▓ ▓▓         │  │                              │  │  ⬤  ⬤ ⬤  ⬤  ⬤               │
│ 0 ┼──────────────────────    │  │ 0    25    50    75    100   │  │ 0    25    50    75    100   │
│   0   .2   .4   .6   .8   1  │  └──────────────────────────────┘  └──────────────────────────────┘
└──────────────────────────────┘   (scrubbed; detent at each label)

ACT 6 (unpinned)
┌──────────────────────────────┐
│ Find a race  [ Ohio Sen…   ▾]│  combobox, 44 px tall, 16 px input text
│ ┌ field map 390×300 ───────┐ │  selected race full, others 22%
│ └──────────────────────────┘ │
│ <race label>                 │
│ 1 ┤      ╭──teal──╮ ╭ T-0    │  SVG chart: the winner's price path
│   ┤ ─────╯        ╰─┤        │
│ 0 ┼─────────────────┴────    │
│ Won: <outcome label>         │
└──────────────────────────────┘
```

### 2.1 What would look cheap in the storyboard, and the better version

1. **Scroll-scrubbed point flights** (smearing, rubbery, speed-dependent; a momentum fling turns them into noise). Better: triggered springs (decided in §2). Scrubbing stays only where time is the subject (Act 4) and for the in-place loosen (Act 0).
2. **"A faint tremble"** reads as a glitch or an error shake. Better: a one-time underdamped settle, perpendicular to the axis only, so the value never moves.
3. **Particle-text numerals** can read as crypto. Better: an even stipple grid, no glow, a 1-D optimal-transport dissolve.
4. **The phone sheet** for the explorer: a modal layer with nested scroll on a reading page (scroll chaining, URL-bar resize). Better: inline on a phone, chart under the search (D12). With one path per race there is even less to hold in a sheet.
5. **GSAP, Motion and d3:** about 60 KB gzip for features the house kit already has (`lib/ease`, `spring`, `useStage`). d3-scale's linear scale is ten lines. Better: no new runtime dependency (D4).
6. **"Safe zone" as one band:** a race is "safe" by its favourite's price, so safe upsets sit at the far left. Better: two quiet bands, with the upsets named (truer and more interesting).

## 3. Renderer

Points: N contracts (3,000–6,000), with per-act layouts, staggered spring flights, trails, sizes and picking.

| Option | Bytes (gzip) | CSP (no eval) | CPU per frame (6k, 4x throttle) | GPU per frame (DPR 3) | Verdict |
|---|---|---|---|---|---|
| R3F + three + custom shader | about 155 KB (three) + 40 KB (R3F) | ok | React reconciler + three's scene graph: about 1–2 ms | fine | **No.** Blows the budget (the paper total is 261–320 KB). |
| regl | about 25 KB | **no**: regl compiles commands with `Function()`, which the site's `script-src` blocks (no `unsafe-eval`) | small | fine | **No** |
| Canvas2D | 0 | ok | 6k `arc()`s and fills batched by class, about 2–3 ms; ×4 throttle about 8–12 ms. Trails add 6k × 6 segments, about 4 ms ×4. JS springs 6k × 2 axes, about 0.3 ms ×4. Total 12–20 ms at 4x, which **misses 45 fps** in Act 4 | CPU raster at DPR 3 (1170×1461 px) | Fallback only |
| **Raw WebGL2, instanced quads** | renderer chunk about 12–16 KB | ok | 6 uniforms + 1–2 draw calls, **no per-frame buffer uploads** (springs are evaluated in the vertex shader from start, velocity, target and a delay per point): about 0.15 ms; ×4 about 0.6 ms | at DPR 3, r = 2.2 css px gives a 13×13 px quad. 6k × 169 ≈ 1.0 M fragments, plus pile overdraw ×1.5, plus 6k × 6 trail quads: **about 0.5–1 ms** on an M-class integrated GPU | **Chosen** |

**Why instanced quads and not `gl.POINTS`:**
- Point sprites are culled when their centre leaves the viewport, which pops points mid-exit in Act 2.
- `gl_PointSize` limits vary by driver.

**Mechanics:**
- One static vertex buffer (unit quad), plus per-instance attributes: `from` (vec2), `vel` (vec2), `to` (vec2), `t0` (start time with stagger), radius from and to, alpha from and to, and flags (venue, won, selected).
- The vertex shader evaluates the critically damped closed form `x(t) = to + (Δ + (v + ωΔ)τ)e^{−ωτ}`.
- **Retarget:** the CPU evaluates the same formula for every point at `now` (6k × 2 axes, about 0.1 ms), writes `from` and `vel`, and uploads once.
- **At rest is exact by construction.** Once every point's |Δ| < 0.25 device px and |v| is small, the CPU writes `from = to` and `v = 0`.
- **Picking:** a CPU uniform grid over the resting positions.
- **Trails** (Act 4): a second instanced draw of segments from the series, with alpha by age.
- **Deterministic** under Playwright's fake clock, because time comes from rAF and `performance.now`. That's needed for the video.
- **Stage kit reuse:** `useStage` (DPR up to 3, governor, offscreen pause, context loss), `useFallback`, `lib/gl.ts` `program()`, `lib/ease.ts`.
- The renderer is a dynamic `import()` inside `create`, and `tests/client-graph.test.ts` gains the new Live file.

**Text and HTML first:**
- The page is a server component: title, byline, the Act 0 numeral as real text (the LCP element), narration, cards and method are all in the first HTML.
- The scene chunk and the point data load on `whenIdle` or when the stage is 600 px away.
- The numeral's text is the scene's poster, so nothing is ever blank.

## 4. Data, fixture and gates

**Build-time read:**
- `lib/midterm/bundle.ts` (server-only) reads `public/data/midterm-markets.json` with `fs` at build.
- It validates against a hand-written runtime schema (a TS type guard mirroring SCHEMA.md), so no zod dependency.
- It records the SHA-256 and `meta.research_commit` for the method section.

**Client data**, from static route handlers (`force-static`, generated at build from the same lib):
- `/data/midterm-markets/points.bin`: columnar Uint16 prices × 4 snapshots, Uint16 log-volume, Uint8 flags, Uint16 race-venue index. About 13 B a contract: **42 KB raw, about 25 KB gzip at 3.2k contracts; about 46 KB gzip at 6k.**
- `/data/midterm-markets/races.json`: labels and index for the explorer, loaded when the explorer nears.
- `/data/midterm-markets/trails.bin`: winner paths at 12 h steps (61 steps × race-venues × Uint16). About 1.5k × 61 × 2 = 180 KB raw, about 110 KB gzip. Prefetched when Act 3 is reached; never on initial load.
- `/data/midterm-markets/series/<race_id>.json`: full-resolution paths for one race, fetched on selection.
- The page never fetches the 4 MB series file.

**Fixture:**
- `scripts/midterm-markets-fixture.mjs` is a seeded generator that writes a SCHEMA-valid `tests/fixtures/midterm-markets/{bundle,series}.json` with `meta.synthetic: true`.
  - About 500 races, about 3,200 contracts, and a contested share near 15%.
  - Labels read "Synthetic race 001 (Senate)"; outcomes "Outcome A/B".
  - Every page served with the fixture carries a visible "Synthetic fixture" line and `noindex`.
- A `stress` variant has 6,000 contracts for the performance runs.
- Loaded only when `MM_FIXTURE=1` and `VERCEL` is unset.

**Gates** (the build or the tests fail):
1. **Real data.** `lib/midterm/bundle.ts` throws during `next build` when:
   - the bundle is missing,
   - `meta.synthetic` is true,
   - the fixture is requested on Vercel, or
   - a build is run without `MM_FIXTURE=1` while the fixture is in the production path.

   On top of that:
   - A vitest import-graph test fails on any import of `tests/fixtures` from `app/`, `components/`, `lib/` or `content/`.
   - A post-build scan fails if the fixture's sentinel string (`"SYNTHETIC-FIXTURE"`) appears anywhere in `.next/` for a deploy build.
   - Proved red then green with `scripts/midterm-gate-proof.sh`.
2. **No literal numbers in copy.**
   - The copy lives in `content/midterm-markets.tsx`.
   - A TypeScript-AST test fails on any digit or % in JSX text or string literals there or in the page and its components.
   - Allowlist: ISO dates, snapshot labels T-30/T-7/T-1/T-0, H1–H4, "Fig. 1".
   - `<Num>` keys are typed paths into the bundle type, so a wrong key fails the type check.
   - An e2e check also asserts that every digit run in `<article>` text sits inside `[data-num]` or matches the allowlist.
3. **Data at rest** (dev and test only).
   - `window.__mm.check()` runs a WebGL2 transform-feedback pass of the same vertex shader over 256 sampled points, reads back the GPU's positions, and compares them with the layout's CSS-px targets (≤ 0.5 px).
   - An e2e spec walks every act, waits for `data-settled`, and asserts.
4. **Palette.**
   - Vitest parses `globals.css`, the page CSS and `lib/midterm/palette.ts`, converts every colour to OKLCH, and fails if any colour with C ≥ 0.02 has a hue in [0°, 45°) ∪ [330°, 360°) (red/pink) or [215°, 330°) (blue/indigo/purple).
   - The e2e version sweeps the computed `color`, `background-color`, `border-color`, `fill`, `stroke` and `outline-color` of every element on the page, in both themes, including `:hover` and `:focus` states via forced pseudo-classes. It also checks the canvas palette the renderer reports.
5. **Fallback parity.**
   - The static SVG figures (one per settled state, built at build time by the same layout functions, served as files and loaded only in fallback mode) carry `data-n` per class.
   - Vitest checks that their counts equal the bundle-derived counts and the scene's counts.
   - An e2e no-WebGL run compares the rendered `data-n` with the readouts.

**Further gates:**
- `<Num>` sums must match: the client's per-race-venue accuracy and contested counts equal `headline.*.n`, and the binning of `contracts` reproduces every `calibration` bin's n and hit rate. This catches schema misreadings.
- Party words are banned in the copy.
- "Pre-registered" is gated by the tag check.
- The site's existing copy, contrast and Lighthouse configuration tests are extended to the new page.

## 5. Performance budget and how each number is measured

| Number | Budget | Measured by |
|---|---|---|
| Frame rate, MacBook | 60 fps through every act | `?debug=1` frame-time panel (the stage kit's), headless Chromium with the GPU (`--use-angle=metal`). Headless only (owner's rule), so a true 120 Hz ProMotion check is reported as "needs a real device". |
| Frame rate, phone class | ≥ 45 fps at 4x CPU throttle, 390x844 | CDP `Emulation.setCPUThrottlingRate(4)`; a frame-time harness records rAF deltas through a scripted scroll of every act. Report p50 and p95 frame time and the share of frames over 22 ms. |
| LCP | < 2.5 s mobile | Lighthouse mobile (simulated slow 4G, 4x), local prod build (`pnpm test:lh` config extended) |
| INP | < 200 ms | Playwright: PerformanceObserver `event` entries with `interactionId` during the toggle, a combobox search and a point tap, at 4x throttle |
| CLS | ≤ 0.01 | Lighthouse plus a layout-shift observer through the story |
| Transfer, initial | ≤ 320,000 B (own block, D14). Target about 300 KB: house shell about 262 KB, plus about 10 KB story client, about 15 KB scene, about 25 KB points | `lighthouserc.prod.json` block `/midterm-markets$` (pessimistic) |
| JS on the route | Reported first-load JS and lazy chunks | `.next` build manifest plus the Playwright network log |

The numbers go into a new repo-root `CLAUDE.md` section, "Measured: /midterm-markets" (D3).

## 6. Skill and MCP table

| Skill or MCP | What it drives |
|---|---|
| impeccable | The critique run (two isolated assessments plus detector); `audit` and `polish` at the end of B2 and in B4; `detect` after UI edits |
| frontend-design | §1: tokens, type, wireframes, principles, the generic-defaults check |
| find-animation-opportunities | Gate for every motion in §2; rejects listed in §2.1 |
| animation-vocabulary | The name for every motion in §2 |
| emil-design-eng | Easing, durations, interruption, exits faster than entrances, press feedback on controls |
| apple-design | Scroll pacing (detents, hysteresis), springs from the presentation value, velocity carry, reduced motion |
| animate | Implementation order for each motion while building |
| review-animations | After every act (B2) and in B4 |
| improve-animations | Whole scene, `deep`, end of B2 and B4 |
| vercel-react-best-practices | Server component page; no `next/dynamic` (house pattern); renderer via `import()` in create; idle prefetch; `server-serialization` (no 1 MB bundle to the client); passive scroll listener; refs for per-frame values |
| dataviz | The palette validator (run, not eyeballed); won/lost by fill; one axis; the table view; legends |
| mobile-native | svh for the sticky stage; 16 px combobox text; `touch-action` on the stage; no sheet; `overscroll-behavior: contain` on lists |
| web-design-guidelines | Accessibility and UI-guideline review of the explorer and controls (B4) |
| superpowers: test-driven-development | Gates written red first (B2 order: gates before acts) |
| superpowers: verification-before-completion | No claim without a command's output |
| vercel:access-protected-vercel-deployment | Used to try the SSO preview; the OIDC token was stale, so toxic-flow was read from code |
| vercel:performance-optimizer (agent) | B4 performance review |
| hyperframes | B5: second video version to compare with the Playwright-capture version |
| Playwright MCP (headless, isolated) | Live-site screenshots; per-act shots at three viewports plus reduced motion; console reads |
| tavily / exa MCP | B3: open each press-context link and check the paraphrase matches the source |
| Not used | claude-in-chrome (owner: headless only); Figma, Canva, Notion and other connectors (irrelevant); founder-*, equity-research, supabase (off-topic); prototype (runs only when invoked by the user) |

## 7. Open questions with the answer taken (all logged in DECISIONS.md)

Q1, libraries: none added (D4). Q2, renderer: raw WebGL2 (D5). Q3, hues: one teal, Polymarket only (D6, revised by D24). Q4, phone explorer: inline, not a sheet (D12). Q5, budget: own 320,000 B block (D14). Q6, title: a bundle-filled template until the results, then the owner picks (D17). Q7, units: one point per contract, folding to one per race and venue for the axis acts (D8). Q8, the calibration population and bin edges are assumed to be all contracts with non-null `p.t0`, bins `[lo, hi)` with the last closed; a parity test proves or fails it (D9). Q9, CLAUDE.md doesn't exist, so a short one is created (D3). Q10, fixture builds are allowed locally only (D16).

## Milestones (B2 order) and checks after each

1. Shell and copy skeleton
2. Gates (red first)
3. Act 0
4. Act 1
5. Act 2
6. Act 3
7. Act 4
8. Act 5
9. Act 6 (the explorer)
10. Static fallback
11. Method and limits

After each act:
- Headless Playwright at 390x844, 768x1024 and 1440x900, plus reduced motion, into `docs/midterm-markets/screenshots/<act>/`.
- Console clean.
- review-animations.
- The "would Apple ship this frame" look.
- A local commit (`git add <paths>`). No push while on the fixture.
