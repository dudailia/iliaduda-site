# /midterm-markets: morning report (overnight run, 1 → 2 Dec 2026)

## Where it is

- **PR:** https://github.com/dudailia/iliaduda-site/pull/17 — "midterm-markets: working paper", into main. **Not merged.**
- **Preview** (Vercel, SSO-protected):
  - the code at aedddb9 (checked tonight: card, compression): https://iliaduda-site-1dyofzouz-dudailias-projects.vercel.app/midterm-markets
  - the code at ac75eb3 (D69; checked: both files br with the hour's cache, byte-identical, the fixture route 404): https://iliaduda-site-1cc4q6fit-dudailias-projects.vercel.app/midterm-markets
  - branch alias, always the latest push: https://iliaduda-site-git-midterm-markets-dudailias-projects.vercel.app/midterm-markets
- **Branch:** `midterm-markets` pushed. aedddb9 is the overnight code and f2dbaaf this report; the 2 Dec commit after them is D69 (below). main is an ancestor, so no rebase is needed.
- **Status:** the paper is live-ready (`status: 'published'`, no `noindex`, D54), because the research repo is PUBLIC and `prereg-v1` is tagged. Nothing reaches production until you merge.
- **Data:**
  - The bundle is byte-identical to `results/site/` at research HEAD e00c1a4. The three commits after the outputs touch only the README, CI and tests (D45, D62).
  - 503 races, 810 contracts.
- **Desktop** (`~/Desktop/midterm-markets-post/`):
  - `midterm-markets-1080x1350.mp4` and `cover.png`: re-recorded at 01:09 from the build of aedddb9 (34.0 s, 30 fps, H.264 yuv420p, 6,833,538 B; the 2 px edge rule painted out). The previous cut is in `compare/previous-capture-1dec.mp4`; frame for frame the two tell the same shots, the new one with tonight's 12 px labels and the meter band arriving on settle.
  - the research figures a–d, from research HEAD (D63)
  - `carousel.pdf` (7 slides) and `carousel/slide-1..7.png` (D60)
  - `compare/hyperframes-cut.mp4`: the HyperFrames version that was not kept (D58)

## 2 Dec, morning: Fig. 1's files moved into public/ (D69, your answer to D64)

- **The files:** `points.json` and `trails.json` are committed in `public/data/midterm-markets/`, and their two route handlers are gone.
  - They are byte-identical to what the preview's routes served (63,361 B and 154,451 B, compared with `vercel curl`).
  - The URLs, their `?v=` version and the one-hour cache are unchanged.
- **Kept in step with the bundle:**
  - `pnpm data:midterm` rewrites both files from the real bundle. Run it after every `make site-data` (CLAUDE.md says so).
  - `tests/midterm-static-data.test.ts` fails while either file is stale, and so does the page's own build (`lib/midterm/static-check.ts`). A stale file can't deploy.
- **The fixture:** a fixture build asks for `/data/midterm-markets/fixture/*`, a route that is a 404 on every real build. Checked under `MM_FIXTURE=1 next dev`; nothing synthetic is written to `public/`.
- **Compression:** `next start` now gzips both files (points.json 16,901 B on the wire), so the D64 exception is removed from `lighthouserc.json`. `uses-text-compression` passes on /midterm-markets.
- **Local transfer:** 283,753 B, down from 327,456 B, under the 320,000 B budget.
- **Full check:** all green at 10:05:
  - typecheck and lint;
  - 1,324 unit tests (73 files);
  - the build;
  - e2e: 812 passed, 76 skipped, 0 failed;
  - every Lighthouse assertion on all 15 URLs.
- **Screenshots:** headless Chromium and WebKit at 390x844 and 1440x900. Every act and the explorer drew from the static files, with 0 overflow and 0 errors. `screenshots/c1/d69-static-files.png` shows the swarm and the night of the count in WebKit, the night of the count in Chromium, and Favourite lost.
- **Video and cover:** not re-rendered. Nothing visible changed.

## What changed overnight

### The briefs' steps

- **Done before midnight:** bundle sync (D45); title kept; WebKit at 390x844, 1440x900 and reduced motion (D49); Contents thumbnail with a live miniature (D51); pre-registration wording verbatim from the README (D47); "Data: Polymarket public API", no employer on the paper (D46, D48); go-live (D54).
- **LCP on the preview:** 1.60, 2.16, 2.16 s, with the scene kept (D57).
- **HyperFrames:** a 34 s 4:5 cut, compared frame by frame with the Playwright capture. The capture was kept (D58).
- **Links:** every link resolves except `iliaduda-site/tree/main/lib/midterm`, which 404s until the merge (D59).
- **LinkedIn carousel:** 7 slides at 1080x1350 in the site's faces. Every number comes from the bundle (D60).
- **Favourite lost (Fig. 2), D61 and D68:**
  - It is a toggle beside the search, showing its count of 25.
  - When on, the explorer opens on the biggest upset. The list holds every upset, the dearest favourite first, with its T-0 price.
  - Typing narrows the list within the upsets.
  - On the map, the upsets stay at half strength and the rest fade to a trace.
  - The list is derived from the bundle. `tests/midterm-upsets.test.ts` also checks it against the research session's own table (`summary.json` `post_hoc.upsets`), and it matches.
- **Snapshot wording:** now "…, when the first polls closed", as the research README's final pass reads (D62).

### The second motion pass (review-animations, improve-animations deep), both engines (D65)

- **Without WebGL2 the overlay and readouts never showed.** This was a HIGH, a11y; the stills now carry them.
- **The calibration toggle:** it keeps its step, so it flies on a quicker spring (ω 14), and its bins wait for the dots to land.
- **Steps:** what two steps share stays put instead of fading out and back.
- **Transitions:**
  - The meter band is a transition on settle.
  - A new race's chart swaps through the house blur with its line.
  - The stills crossfade with no dip, and Act 4's stills follow the snapshot.
  - Option fills transition, but not on keyboard focus.
- **Smaller fixes:**
  - The numeral's loosen no longer lags.
  - The stagger waits for velocities.
  - Hover is gated to fine pointers.
- **Act 4 laid out ahead (D67).** WebKit lost one 134–161 ms frame on arriving at the night of the count. The swarms are now laid out while the field rests on a neighbouring step, and its worst frame is 54 ms.

### /impeccable audit and polish (D66)

- **Labels:** the overlay and explorer labels go from 11 to 12 px. The 10 px share-axis ticks are kept, because "100%" fits the phone's 30 px margin only at 10 px.
- **Pre-registration quote:** its rule is now the 1 px hairline.
- **DESIGN.md:** it now documents the paper's scroll-told figure, its stills and its miniature, which the auditor flagged as undocumented.
- **No owner question:** impeccable's "ask the owner" step was answered by the brief's "never ask".

### The full check

- **First run:** green except one Lighthouse assertion on /midterm-markets, `uses-text-compression`.
  - The cause is a quirk of `next start` (Next 16.3.4): it compresses no route-handler response, so the 60 KB `points.json` went out raw locally.
  - Vercel serves it with brotli, checked on the preview.
- **The fix:** the local assertion is off for that one page, with the reason in `lighthouserc.json` (D64).
- **Second run:** **all green** (01:07): typecheck, lint, 1,320 unit tests, build, e2e 812 passed / 76 skipped / 0 failed, and every Lighthouse assertion on all 15 URLs.

## Measured tonight

| | Result |
|---|---|
| Unit tests | 1,320 / 1,320 (72 files) |
| e2e, midterm only, Chromium desktop and phone and WebKit (375x667, 390x844, 430x932, 1440x900, reduced motion) | 90 passed, 0 failed |
| Full e2e (second check) | 812 passed, 76 skipped (projects that do not apply), 0 failed |
| Frame rate, Chromium 390x844, every act by wheel | 119–120 fps (a 120 Hz headless clock), p50 8.3 ms, p99 10.4 ms, 0.1% over 22 ms |
| Frame rate, WebKit 375x667, 390x844 and 430x932 | 30 fps at every act. That is headless WebKit's own clock: a blank page measures the same 33 ms. The night of the count's worst frame fell from 134–161 ms to 54 ms (D67). |
| Overflow and errors, 14 screenshot runs | 0 horizontal overflow, 0 page or console errors |
| Lighthouse LCP on the preview (D57) | 1.60, 2.16, 2.16 s |
| Transfer, local `next start` (2 Dec, D69) | 283,753 B, with points.json gzipped to 16,901 B (was 327,456 B) |
| Data routes on Vercel | `content-encoding: br` |
| Link preview card in the built HTML | Checked on the preview: title, description, canonical, `og:type article`, a 1200x627 PNG (title, the swarm in teal, the host line) for Open Graph and `summary_large_image`. On production the host line and canonical read the production domain; `noindex` is preview-only (app/layout.tsx). |

## Screenshots

- `docs/midterm-markets/screenshots/c1/`:
  - `overnight-chromium-390x844.png`, `overnight-webkit-390x844.png`, `-reduced` and `-dark`: every act, the explorer with Favourite lost off and on, the register, the method and the home Contents entry.
  - `favourite-lost-on.png`: light, dark and desktop.
  - `video-hf-vs-playwright-*.png`: D58.
- The full set (14 runs: both engines at 375x667, 390x844, 430x932 and 1440x900, dark, reduced) stayed in the session scratchpad. It is too large for the repo.

## Skill and MCP table (tonight)

| Skill or MCP | What it changed |
|---|---|
| review-animations (second pass) | Every act on Chromium and WebKit. No feel-breaking issues in the new motion. Fed the improve-animations list. |
| improve-animations (deep, auditors) | The D65 list: the no-WebGL2 overlay (HIGH), the toggle spring and bins, held parts, the meter band, the chart and still crossfades, Act 4 stills, the option fill, loosen lag, stagger velocity, gated hover. Nine findings declined, with reasons (D65). |
| impeccable (audit, polish) | 12 px labels, the 1 px quote rule, the DESIGN.md entries. Its detector's font-family warnings were false positives (`@font-face` names). |
| hyperframes | The full HyperFrames cut, real data, compared frame by frame. Kept the capture (D58). The comparison found a 2 px edge rule in every captured frame, now painted out. |
| vercel:access-protected-vercel-deployment | `vercel curl` and the OIDC header for Lighthouse, link and compression checks on the protected preview. The token was never printed or stored. |
| Playwright (headless scripts and the e2e suite) | Every screenshot, the frame harness in both engines, the carousel PDF and PNGs, and the video frames. |
| exa MCP | Confirmed the Kalshi study page that answers 429 to scripts (D59). |
| superpowers (verification) | Nothing claimed without output. The Lighthouse failure was traced to the server before any change. |
| Not used | claude-in-chrome (headless-only rule); report-pdf (the carousel is in the site's design, not that skill's dark theme). |

## Every decision tonight (D45–D68, in `DECISIONS.md`)

| # | Decision |
|---|---|
| D45 | Bundle sync: accept `research_commit` = HEAD's parent when HEAD commits only that run's outputs and the files are byte-identical |
| D46 | Employer: the paper only (your answer) |
| D47 | Pre-registration paragraph quoted verbatim from the README |
| D48 | "Data: Polymarket public API" in Fig. 1's caption, linked |
| D49 | WebKit: the macOS 15 build of the same revision (the macOS 26 build crashes) |
| D50 | Installed the Chromium revision `cv-pdf.mjs` needs |
| D51 | Contents thumbnail: Fig. 1's swarm in teal, plus a live miniature (9 s a turn) |
| D52 | Contents byline "Independent research · December 2026" |
| D53 | `post_hoc` beside the 71% and in Method, always under its own label |
| D54 | Go-live: published, `noindex` removed |
| D55 | The rewritten research history: references replaced with descriptions |
| D56 | A fresh development OIDC token for the preview |
| D57 | LCP measured on the preview: 1.60–2.16 s |
| D58 | HyperFrames vs Playwright: the capture kept; its edge rule painted out |
| D59 | Links: all resolve but `tree/main/lib/midterm` (404 until merge) |
| D60 | Carousel: 7 slides, site faces, bundle numbers |
| D61 | Favourite lost: toggle, list, map, from the bundle |
| D62 | "…, when the first polls closed" |
| D63 | Research figures refreshed from HEAD |
| D64 | Local Lighthouse compression assertion off for /midterm-markets only (superseded by D69) |
| D65 | Second motion pass: the fixes and the declined items |
| D66 | Impeccable: 12 px labels, the 1 px rule, DESIGN.md |
| D67 | Act 4's swarms laid out ahead of arrival |
| D68 | Favourite lost: three strengths on the map |
| D69 | (2 Dec, your answer) points.json and trails.json are static files in `public/`, kept in step by a test and the build; the D64 exception is removed |

## Check before merging

1. **`iliaduda-site/tree/main/lib/midterm`** (the page's "page" link) 404s until this branch is in main. Click it after the merge.
2. ~~**D64:** the compression assertion.~~ **Resolved by D69:** the files are in `public/` and the assertion is back. From now on, `make site-data` must be followed by `pnpm data:midterm`. The test and the build fail until it is.
3. **DESIGN.md** gains a /midterm-markets paragraph in Figures › Motion, a line in the reduced-motion list and one in the Contents list. Read them as the design record.
4. **Site-wide, left for you:**
   - The Contents miniatures redraw while at rest (shared `components/thumbs/live.ts`).
   - The shared stage kit wakes every frame while idle.
5. **The video:** it was re-recorded tonight from the final build. Watch it once on your phone, sound off, before posting. The carousel's slide 3 carries the bundle's own post-hoc label: keep it if you post that slide.
6. **Kalshi's** study page answers 429 to scripts. It exists (checked through a reader), but click it once.
7. **Open PRs:** #16 (toxic-flow) touches `tests/forbidden.ts`, `tests/contrast.test.ts` and the Lighthouse configs too. Whichever merges second needs a rebase.
8. **Not measured:** a real iPhone, ProMotion pacing and the URL bar's behaviour. Headless WebKit runs a 30 Hz clock.
