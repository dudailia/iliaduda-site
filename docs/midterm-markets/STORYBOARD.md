# midterm-markets: storyboard and visual spec

Route: `/midterm-markets` on iliaduda.com. Branch: `midterm-markets`. Working title: "The 98% problem". The final title is picked once the results are in, and it has to be true to them.

## The idea in one line

Every contract is a point of light. The hero number is made of those points. As you scroll, the number breaks apart into the races it was built from, and you watch the easy ones leave until only the races that tested the markets are left.

## Who sees it, and where

- Most people arrive from LinkedIn on a phone. Design at 390x844 first, then scale up.
- Recruiters and quant interviewers read the method. It has to be rigorous and checkable.
- The video for the post is captured from this page, so every act also has to work as a 4:5 frame.

## The bar

Reference level: the best data journalism (NYT Upshot, Bloomberg Graphics, The Pudding), with Apple-grade motion: precise, physical, calm. It should look expensive.

It should not look like crypto, a casino, or cable-news election night: no neon, no glitch, no confetti, no ticker tape, no flags.

Inherit iliaduda.com's existing tokens, type and page chrome so this reads as one of Ilia's working papers. The single signature element is the point field. Keep everything around it quiet.

## Hard visual rules

- **No party colors.** No red, no blue, no purple anywhere on this page, not even as hover states. The two venues get two hues that carry no political meaning, picked in the design plan. A won outcome and a lost outcome are told apart by fill and brightness, never by red versus green.
- **At rest, data is exact.** When an act settles, every point sits exactly where its value puts it. Motion happens only between states. No idle jitter or noise that moves a point off its value.
- **One orchestrated scene.** The point field is the motion. No fade-up on every section, no hover animation on every card.

## Acts (scroll-driven, native scroll, pinned stage)

Durations are suggestions. The plan refines them with animation-vocabulary names and real easing curves.

**Act 0: The number.** The headline accuracy from the bundle (`headline.accuracy_all`, never a hard-coded value) is drawn in large numerals made of the contract points themselves. Under it, one plain line says what the press reported, linked to sources from `meta.press_context`. The numerals hold for a beat, then begin to loosen.

**Act 1: Most races weren't races.** The numerals dissolve. Each point flies to its true position on one horizontal axis, the T-0 price of the eventual winner, from 0 to 100. A beeswarm forms with heavy piles at the far right. The safe zone (0.90 and above) gets a quiet band and a count that renders from `headline.share_safe`.

**Act 2: Remove the easy ones.** Safe points dim and drift out of the frame. The axis rescales to the contested range, and the remaining points spread out and breathe. The accuracy figure re-counts to `headline.accuracy_contested`, with its interval shown as a soft band rather than a ± sign.

**Act 3: Calibration.** The points fall into ten bins and stack into columns. The diagonal of perfect calibration draws itself in, and Wilson intervals appear as translucent bars. A toggle switches between all races and contested races (`calibration.t0.all` and `calibration.t0.contested`).

**Act 4: Time.** Scroll scrubs from T-30 to T-7 to T-1 to T-0. Points migrate along the axis with short fading trails from the series file, so you watch the markets converge. Small labels mark each snapshot date.

**Act 5: Thin markets.** Point size maps to 24-hour volume. Thin markets get a faint tremble before settling (a one-time transition, not idle motion). Three tercile readouts render from `liquidity`.

**Act 6: Explorer.** The stage unpins into an interactive tool. Search any race, see both venues' price paths for the eventual winner, the T-0 snapshot marked, the outcome shown. Keyboard accessible. On phone it opens as a sheet.

**Conclusion cards.** For H1 to H3, cards for "supported", "not supported" and "inconclusive (low power)" are written before the real data arrives. Only the card named in `verdicts` opens. H4 is a short descriptive paragraph.

**Method and limits.** Plain-English method, the pre-registration tag linked to the public repo, exclusions with counts, the power note next to H2, venue coverage notes, and a link to the repo.

## Motion language

- Springs with real mass for point flights, staggered by a data property (price or race order), never by random delay.
- Curves are named and reused. Counting numbers ease out and land on the exact value.
- Respect `prefers-reduced-motion`: each act renders as its settled state, crossfades only.

## Rendering and performance

- Text and HTML come first. The scene lazy-loads after the page is readable.
- About 3,000 points, maybe up to 6,000. The plan picks the renderer with measured numbers (R3F instanced points with a custom shader, raw WebGL or regl, or Canvas2D).
- Budgets: 60 fps on a recent MacBook, at least 45 fps at 4x CPU throttle at 390x844, LCP under 2.5 s on mobile, INP under 200 ms. Measure on the real target and record the numbers in CLAUDE.md.
- No WebGL, or reduced motion: static SVG figures with the same data and the same composition.
- Libraries: GSAP with ScrollTrigger for the scroll timeline, Motion for component-level animation, d3-scale and d3-shape only. Reuse any version already in package.json. Native scroll; no Lenis unless the site already uses it.

## Gates (build fails if any is broken)

1. **Real-data gate.** The production build fails if the bundle has `meta.synthetic: true` or if the page imports the fixture. Prove it red once, then green.
2. **No literal numbers in copy.** Every figure in the page's prose renders from a bundle key through one `<Num>` component. A test fails on any hard-coded percentage or count in the page's copy (dates and snapshot labels are allowlisted).
3. **Data at rest.** In a dev-only check, after each act settles, sampled points are within 0.5 px of their data positions.
4. **Palette gate.** The page's tokens contain no red, blue or purple hues (check hue ranges, not names).
5. **Fallback parity.** The static figures use the same bundle and show the same counts.

## Video and stills (captured from this page)

- 4:5 at 1080x1350, 30 fps, about 35 seconds, deterministic frame capture (reuse the pipeline from the iliaduda.com launch video).
- Shot list: Act 0 numerals (2 s hold), dissolve into Act 1, the easy races leave (Act 2), calibration bins (Act 3), the T-30 to T-0 scrub (Act 4), end card with the page URL.
- Burned-in captions, because most people watch on mute. No music needed.
- Stills: a 1080x1350 cover frame from Act 0, plus the three research PNGs as a carousel option.
