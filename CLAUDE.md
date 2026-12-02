# iliaduda-site: notes for Claude Code

Start here, then read the files below. This file holds only what they don't.

- `PRODUCT.md`: who the site is for, budgets, hard constraints (CSP, confidentiality, no invented numbers).
- `DESIGN.md`: tokens, type, layout, and every motion rule.
- `HANDOFF.md`: history and owner rulings, newest first.
- `docs/midterm-markets/`: the /midterm-markets paper's PLAN, DECISIONS (each choice taken overnight without the owner), SCHEMA (the bundle contract with the research repo), STORYBOARD and screenshots.

Standing rules: never merge, never push to main, `git add <paths>` (never `-a`), every browser check headless (Playwright), never pass a file path to the `vercel` CLI (it deploys the folder).

## /midterm-markets

- **Data:** `public/data/midterm-markets.json` and `-series.json` are written by the research repo (`~/code/midterm-markets`, `make site-data`), read at build time only (`lib/midterm/load.ts`). The page derives its points in `lib/midterm/derive.ts` and lays them out in `lib/midterm/layout.ts`; the WebGL field (`components/figures/midterm/renderer.ts`), the still SVG fallback and the tests all use the same layout.
- **Fixture:** `tests/fixtures/midterm-markets/` (`node scripts/midterm-markets-fixture.mjs`, `--stress` for about 6,000 contracts). It is read only with `MM_FIXTURE=1` outside Vercel. Every other build refuses a synthetic or missing bundle.
- **Gates:** `tests/midterm-gates.test.ts` (real data, no literal numbers in copy, palette by hue range); `tests/midterm-parity.test.ts` (every drawn count equals the bundle's). `bash scripts/midterm-gate-proof.sh` proves each gate red, then green.

### Measured: /midterm-markets (2026-11-30, on a pre-publication research commit with the same numbers)

| Number | Budget | Measured | How |
|---|---|---|---|
| Frame rate, 390x844, no throttle | 60 fps | 60.0 fps; p50 16.7 ms, p99 16.8 ms, 0% frames over 22 ms | Headless Chromium, real GPU (ANGLE Metal, Apple M1 Pro). A rAF-interval harness across a wheel-driven scroll through every state, pausing for each flight. |
| Frame rate, 390x844, 4x CPU throttle | ≥ 45 fps | 60.0 fps; p50 16.7 ms, p99 16.8 ms, 0% over 22 ms | The same, with CDP `Emulation.setCPUThrottlingRate(4)` |
| LCP, mobile | < 2.5 s | Observed 184 ms (the numeral, at 4x CPU). Lighthouse's simulated slow-4G LCP is 2.57–2.83 s locally; /vol-surface, which passes on Vercel, scores 2.84 s on the same local run | `sh scripts/lh-local.sh` (three runs, Chrome for Testing, headless) and a PerformanceObserver in Playwright |
| INP | < 200 ms | 48 ms worst (the calibration toggle), 24 ms for search typing and a map tap, at 4x CPU | Event Timing entries with `interactionId`, Playwright at 4x |
| Total blocking time | | 122–132 ms | Lighthouse mobile |
| CLS | ≤ 0.01 | 0 | Lighthouse mobile |
| Lighthouse | perf ≥ 90, a11y 100 | perf 95–96, a11y 100 | Lighthouse mobile, local production build |
| Transfer, initial load | ≤ 320,000 B (own block, D14) | 323,081 B locally, where `next start` sends the route JSON uncompressed (points.json 60,839 B raw, 15,784 B gzip); about 278,000 B with it compressed, as Vercel serves it | Lighthouse `total-byte-weight` |
| JS on the route | | 163,729 B gzip in all: the shared framework, plus the page's island (13.5 KB gzip) and the field's renderer (5.3 KB gzip, loaded on idle) | Lighthouse network requests and `.next/static/chunks` |
| Layout of every state | | About 115 ms all together on a laptop CPU, each computed only when its state is reached | vitest benchmark over `lib/midterm/layout.ts` |

Not measured, needs a real device: 120 Hz ProMotion pacing, a real iPhone's GPU and URL-bar behaviour.
