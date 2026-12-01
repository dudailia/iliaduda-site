# /midterm-markets: morning report (overnight run, 30 Nov → 1 Dec 2026)

## Where it is

- **Preview (Vercel, SSO-protected, `noindex`, paper `pending`):**
  - Branch alias: https://iliaduda-site-git-midterm-markets-dudailias-projects.vercel.app/midterm-markets
  - Last deployment checked: https://iliaduda-site-ffpa8lk0x-dudailias-projects.vercel.app/midterm-markets
  - The branch alias always serves the latest push.
- **Branch:** `midterm-markets`, pushed, **not merged**, no PR opened. toxic-flow-page untouched.
- **Data:** the real bundle, research commit `56536ed9f0e65c8ef8be9c702fc5312333659ea9`, `meta.synthetic: false`.
  - 503 races, 810 contracts, prereg-v1 tagged.
  - The research session added `races[].winner_p` and `favorite_p_t0` at my request; SCHEMA.md is updated in both copies.
- **Nothing is public.** The preview answers 302 to Vercel login without auth. The paper is `status: 'pending'`, so it is not in production or the sitemap, and the page carries `noindex`.

## What was built (B2, B3, part of B4, B5)

- **The page:** title and byline; Fig. 1, a scroll story on a sticky stage; Fig. 2, an explorer; a register of the three pre-written outcomes per hypothesis; method and provenance.
- **Fig. 1 states:**
  - The 95% drawn in 502 stippled race points; misses are rings.
  - The swarm.
  - Safe races leave; contested accuracy counts to 70.7% with its interval.
  - Contracts in ten bins, then unit columns with the diagonal, hit-rate ticks and Wilson bars, and an All / Contested toggle.
  - The T−30 to T−0 scrub with detents and trails.
  - Liquidity terciles.
- **Renderer:** raw WebGL2 instanced quads with closed-form critically damped springs. It is exact at rest (every state tests at 0 px from its data). The text is in the first HTML, and the field loads at idle.
- **Fallback:** a still-figure path for reduced motion and no-WebGL, from the same layout, with a real crossfade.
- **Gates (all proved red, then green):**
  - Gate 1: `scripts/midterm-gate-proof.sh`.
  - Gate 2: TS AST plus a rendered-digit check.
  - Gate 3: a browser rest check in every state.
  - Gate 4: OKLCH hue ranges on tokens and every computed colour, both themes.
  - Gate 5: still-figure counts equal the bundle's.
  - Plus a parity test: every drawn count equals the bundle's, all bins exact.
- **Video and stills:** in `~/Desktop/midterm-markets-post/`.
  - `midterm-markets-1080x1350.mp4`: 34.0 s, 30 fps, H.264 yuv420p, 6,983,881 B.
  - `cover.png` (1080×1350, Act 0).
  - The research figures `a-safe-vs-contested.png`, `b-reliability-t0.png`, `c-convergence.png` (2160×2700).
  - Recorded from the local production build of the pushed commit, real data only, with the Playwright fake clock.
  - Captions are cut on the page's own recorded state changes; every number comes from the bundle.
  - HyperFrames was not tried: plan usage was at 99% at 00:10, and it would only re-wrap the same frames. The capture version is kept.

## Measured (also in CLAUDE.md, with how)

| | Budget | Measured |
|---|---|---|
| Frame rate, 390x844, no throttle | 60 | 60.0 fps, p99 16.8 ms, 0% over 22 ms (real GPU, headless) |
| Frame rate, 390x844, 4x CPU | ≥ 45 | 60.0 fps, p99 16.8 ms |
| LCP | < 2.5 s | Observed 184 ms. Lighthouse's simulated slow-4G LCP is 2.57–2.83 s locally, the same as /vol-surface, which passes on Vercel. |
| INP | < 200 ms | 48 ms worst at 4x |
| TBT / CLS / Lighthouse | | 122 ms / 0 / perf 95–96, a11y 100 |
| Transfer | ≤ 320,000 B (my ask, D14) | 323,081 B locally with the route JSON uncompressed; about 278,000 B as Vercel serves it (brotli, confirmed on the preview) |
| JS on the route | | 163,729 B gzip (page island 13.5 KB, renderer 5.3 KB) |
| axe | | 0 violations, both themes; no target under 24 px; no overflow at 200% text |

## Screenshots

- `docs/midterm-markets/screenshots/b4/`: final. Every state at 390x844, 768x1024 and 1440x900, plus 390 and 1440 dark and 390 reduced motion, with the explorer, register and method.
- `b2/` and `b2-first/`: earlier rounds, the before set.

## Skill and MCP table

| Skill or MCP | What it changed |
|---|---|
| impeccable | Critique of the live site (two isolated assessments): set the bar (points on the phone's first screen, one scene, no hero tile). The detector found 0 issues on the new files. The audit (axe, targets, zoom, focus order) moved the toggle into its step. |
| frontend-design | The two-pass plan; stipple, not particles; one teal; no eyebrows or act numbers. |
| find-animation-opportunities, animation-vocabulary | Named every motion; rejected scrubbed flights, the "tremble" and the phone sheet. |
| emil-design-eng, apple-design | Springs from the presentation value, asymmetric overlay fades, detents in the scrub, the house blur swap, fill-not-scale on radios. |
| review-animations | Twice: exits lead outside-in, the scrub rebuilds only when it moves, the map fades. |
| improve-animations (deep, three auditors) | Readout measures, settle-driven overlays, one retarget per fling, no per-frame allocation, the entry flight into Act 4, a real still crossfade, explorer accessibility. |
| vercel-react-best-practices | Server-rendered page, renderer by `import()`, no 1 MB JSON to the client, a passive scroll listener, memoised map and overlay. |
| dataviz | Validated the palette (teal passes both themes), won/lost by fill, one axis. |
| mobile-native | svh stage, 16 px search input, no sheet, `overscroll-behavior: contain` on the list. |
| vercel:access-protected-vercel-deployment | `vercel curl` to verify the protected preview. |
| Playwright MCP (headless) | Every screenshot and measurement; frame-rate, INP and LCP harnesses. |
| exa MCP | Checked the three press links and paraphrases (they match; see the note below). tavily failed with no API key. |
| superpowers (TDD, verification) | Gates written and proved red first; nothing claimed without output. |
| hyperframes | Loaded; its usage check showed 1% of plan left, so the render was skipped. |
| Not used | claude-in-chrome (headless-only rule), web-design-guidelines (axe covered it tonight), Figma/Canva/Notion (irrelevant). |

## Decisions I made for you

All 43 are in `docs/midterm-markets/DECISIONS.md`. The big ones:

- **D4:** no GSAP, Motion or d3.
- **D5:** raw WebGL2.
- **D24:** one teal, Polymarket only.
- **D7:** indigo is redefined as ink on this page.
- **D11:** triggered springs, with scrubbing only for time.
- **D12:** no phone sheet.
- **D14:** 320,000 B budget.
- **D17:** title from the bundle: "Polymarket called 95% of the 2026 midterms, and 71% of the close races".
- **D30–D33:** races plus contracts as two populations; the numeral is drawn from races.
- **D36:** "pre-registered", with the blind-cache disclosure.
- **D37:** a register, not cards.
- **D41:** a share card built from data.

## Unfinished, or needs you

1. **The final title is yours.** The current one is true to the results (H1 supported).
2. **Research repo link:** `github.com/dudailia/midterm-markets` has no public remote yet, so the link on the page 404s until A3 publishes it. The "pre-registered" wording relies on it.
3. **Press source label:** "Kalshi Research (working paper, Kagan and Baiocchi)". The page cites Kagan and Baiocchi as an *earlier* study and names no authors for this one. The label comes from the research bundle; please confirm it or have it changed there.
4. **Not run:**
   - WebKit: no WebKit build is installed. Opening the PR runs CI's `iphone` project.
   - The full `pnpm check:all` and the full e2e suite. All 1,312 unit tests pass, and so do the 12 midterm e2e checks on Chromium desktop and phone.
   - A real iPhone or ProMotion device.
5. **Not built:**
   - A Contents miniature (the paper has no thumbnail on the home Contents).
   - The shared stage kit still wakes every frame while idle, a site-wide behaviour left for your call.
   - Focus leaving the toggle when its state scrolls away (LOW).
6. **Merging:** rebase after #16 (toxic-flow) merges; both touch `tests/forbidden.ts`, `tests/contrast.test.ts` and the Lighthouse configs.
7. **The video** is ready but unposted. Check the captions' wording on your phone, sound off.
