# iliaduda-site: notes for Claude Code

Start here, then read the files below. This file holds only what they don't.

- `PRODUCT.md`: who the site is for, budgets, hard constraints (CSP, confidentiality, no invented numbers).
- `DESIGN.md`: tokens, type, layout, and every motion rule.
- `HANDOFF.md`: history and owner rulings, newest first.
- `docs/midterm-markets/`: the /midterm-markets paper's PLAN, DECISIONS (each choice taken overnight without the owner), SCHEMA (the bundle contract with the research repo), STORYBOARD and screenshots.

Standing rules: never merge, never push to main, `git add <paths>` (never `-a`), every browser check headless (Playwright), never pass a file path to the `vercel` CLI (it deploys the folder).

## /midterm-markets

- **Data:** `public/data/midterm-markets.json` and `-series.json` are written by the research repo (`~/code/midterm-markets`, `make site-data`), read at build time only (`lib/midterm/load.ts`). Fig. 1's client files, `public/data/midterm-markets/points.json` and `trails.json`, are derived from the bundle and committed beside it. **After every `make site-data`, run `pnpm data:midterm` and commit them**: `tests/midterm-static-data.test.ts` and the page's build both fail while they are stale (D69). The page derives its points in `lib/midterm/derive.ts` and lays them out in `lib/midterm/layout.ts`; the WebGL field (`components/figures/midterm/renderer.ts`), the still SVG fallback and the tests all use the same layout.
- **Fixture:** `tests/fixtures/midterm-markets/` (`node scripts/midterm-markets-fixture.mjs`, `--stress` for about 6,000 contracts). It is read only with `MM_FIXTURE=1` outside Vercel. Every other build refuses a synthetic or missing bundle.
- **Gates:** `tests/midterm-gates.test.ts` (real data, no literal numbers in copy, palette by hue range); `tests/midterm-parity.test.ts` (every drawn count equals the bundle's). `bash scripts/midterm-gate-proof.sh` proves each gate red, then green.

### Measured: /midterm-markets (2026-11-30, on a pre-publication research commit with the same numbers; LCP and transfer re-measured on the preview 2026-12-01)

| Number | Budget | Measured | How |
|---|---|---|---|
| Frame rate, 390x844, no throttle | 60 fps | 60.0 fps; p50 16.7 ms, p99 16.8 ms, 0% frames over 22 ms | Headless Chromium, real GPU (ANGLE Metal, Apple M1 Pro). A rAF-interval harness across a wheel-driven scroll through every state, pausing for each flight. |
| Frame rate, 390x844, 4x CPU throttle | ≥ 45 fps | 60.0 fps; p50 16.7 ms, p99 16.8 ms, 0% over 22 ms | The same, with CDP `Emulation.setCPUThrottlingRate(4)` |
| LCP, mobile | < 2.5 s | **1.60, 2.16, 2.16 s** (Lighthouse mobile, simulated slow 4G, on the Vercel preview of 8a4c860; perf 99–100). /vol-surface measured the same way: 1.99–2.41 s. Observed in a browser: the numeral at 240–440 ms | Lighthouse against the protected preview, with the development OIDC token as `x-vercel-trusted-oidc-idp-token` (`--extra-headers` from a file deleted after). **Locally it reads 2.6–2.8 s, and that is the loopback, not the page:** on 127.0.0.1 every font, the CSS and all JS (259 KB) finish within 36 ms, before the first paint at 104 ms, so Lantern's pessimistic LCP graph charges all of them to the LCP at slow-4G speed. /vol-surface reads 2.8 s locally for the same reason. Measure LCP on a deployment. |
| INP | < 200 ms | 48 ms worst (the calibration toggle), 24 ms for search typing and a map tap, at 4x CPU | Event Timing entries with `interactionId`, Playwright at 4x |
| Total blocking time | | 122–132 ms | Lighthouse mobile |
| CLS | ≤ 0.01 | 0 | Lighthouse mobile |
| Lighthouse | perf ≥ 90, a11y 100 | perf 95–96, a11y 100 | Lighthouse mobile, local production build |
| Transfer, initial load | ≤ 320,000 B (own block, D14) | **279,467 B on the Vercel preview** (2026-12-01, with post_hoc and the quoted pre-registration); 283,753 B locally (2026-12-02, Lighthouse mobile on `next start`; points.json now a gzipped static file at 16,901 B, D69) | Lighthouse `total-byte-weight` |
| JS on the route | | 163,729 B gzip in all: the shared framework, plus the page's island (13.5 KB gzip) and the field's renderer (5.3 KB gzip, loaded on idle) | Lighthouse network requests and `.next/static/chunks` |
| Layout of every state | | About 115 ms all together on a laptop CPU, each computed only when its state is reached | vitest benchmark over `lib/midterm/layout.ts` |

Not measured, needs a real device: 120 Hz ProMotion pacing, a real iPhone's GPU and URL-bar behaviour.
