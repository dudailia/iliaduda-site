import { Meta, Section } from '@/components/CaseStudy'
import { Annotated, Row, Shell } from '@/components/Layout'
import { Def, Num } from '@/components/figures/midterm/Num'
import { Explorer } from '@/components/figures/midterm/Explorer'
import type { OverlayData } from '@/components/figures/midterm/Overlay'
import { Register } from '@/components/figures/midterm/Register'
import { Story } from '@/components/figures/midterm/Story'
import { CI_LEVEL, EXPLORER_TEXT, OVERLAY_TEXT, SNAP_LABELS, hypotheses, steps } from '@/content/midterm-markets'
import { papers } from '@/content/papers'
import { CONTESTED, SAFE } from '@/lib/midterm/derive'
import { FORMATS, day, short } from '@/lib/midterm/format'
import { load } from '@/lib/midterm/load'
import { RESEARCH_REPO, dataVersion, title, titleParts, verdicts } from '@/lib/midterm/page'
import { SNAPS } from '@/lib/midterm/types'
import { pageMeta } from '@/lib/meta'

const paper = papers.find((p) => p.slug === 'midterm-markets')!

export const metadata = {
  ...pageMeta('/midterm-markets', title(), paper.description),
  // Not public until the owner approves it (DECISIONS.md, D25): pending, and never indexed meanwhile.
  robots: { index: false, follow: false },
}


function overlayData(): OverlayData {
  const b = load().bundle
  const bin = (x: (typeof b.calibration.t0.all)[number]) => ({ n: x.n, mean: x.mean_price, hit: x.hit_rate, lo: x.ci[0], hi: x.ci[1] })
  const h = b.headline
  return {
    safeShare: h.share_safe.value,
    accAll: h.accuracy_all.value,
    accCon: h.accuracy_contested.value,
    conCi: [h.accuracy_contested.ci?.[0] ?? h.accuracy_contested.value, h.accuracy_contested.ci?.[1] ?? h.accuracy_contested.value],
    brierAll: h.brier_all.value,
    brierCon: h.brier_contested.value,
    brierFlip: h.brier_coinflip,
    contracts: b.meta.counts.contracts,
    races: h.accuracy_all.n,
    calAll: b.calibration.t0.all.map(bin),
    calCon: b.calibration.t0.contested.map(bin),
    liquidity: b.liquidity.map((l) => ({ n: l.n, brier: l.brier })),
    snapshots: SNAPS.map((s, i) => ({ label: SNAP_LABELS[i]!, date: short(b.meta.snapshots[s]) })),
    text: OVERLAY_TEXT,
  }
}

function Table() {
  const b = load().bundle
  return (
    <table>
      <caption>Calibration at election evening, every contract: ten price bins</caption>
      <thead>
        <tr>
          <th scope="col">Price bin</th>
          <th scope="col">Contracts</th>
          <th scope="col">Average price</th>
          <th scope="col">Share that won</th>
          <th scope="col">Interval</th>
        </tr>
      </thead>
      <tbody>
        {b.calibration.t0.all.map((x) => (
          <tr key={x.lo}>
            <td>
              {FORMATS.cents(x.lo)} to {x.hi >= 1 ? '$1' : FORMATS.cents(x.hi)}
            </td>
            <td>{FORMATS.int(x.n)}</td>
            <td>{x.mean_price == null ? 'none' : FORMATS.cents(x.mean_price)}</td>
            <td>{x.hit_rate == null ? 'none' : FORMATS.pct1(x.hit_rate)}</td>
            <td>{x.ci[0] == null || x.ci[1] == null ? 'none' : `${FORMATS.pct1(x.ci[0])} to ${FORMATS.pct1(x.ci[1])}`}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function MidtermMarkets() {
  const { bundle: b, fixture, sha256 } = load()
  const v_ = `?v=${dataVersion()}`
  const POINTS = `/data/midterm-markets/points.json${v_}`
  const v = verdicts()
  const tag = b.meta.prereg_tag
  return (
    <Shell>
      <article data-paper="midterm-markets" data-fixture={fixture ? 'true' : undefined}>
        {fixture ? (
          <p className="text-meta mt-6 font-mono text-ink" data-fixture-banner>
            Synthetic fixture: nothing on this page is market data.
          </p>
        ) : null}
        <Row className="pt-8 lg:pt-12">
          <div className="mm-head">
            <h1 className="mm-title text-h2 sm:text-h1">
              {titleParts().map((p, i) =>
                p.num ? (
                  <span key={i} data-num={p.num}>
                    {p.text}
                  </span>
                ) : (
                  p.text
                ),
              )}
            </h1>
            <p className="text-meta mt-3 font-mono text-graphite">{paper.byline}</p>
          </div>
        </Row>

        <Story
          numeral={FORMATS.pct0(b.headline.accuracy_all.value)}
          numeralLabel={`Every race of the 2026 midterms with a single favourite on Polymarket on election evening, one point each, drawn as the share the favourite won (${FORMATS.pct1(b.headline.accuracy_all.value)}).`}
          steps={steps()}
          overlay={overlayData()}
          pointsUrl={POINTS}
          trailsUrl={`/data/midterm-markets/trails.json${v_}`}
          toggleLabels={['All races', 'Contested races']}
          caption={
            <>
              Fig. 1. Every race and every contract in the study, one point each, from the research repository&rsquo;s bundle. A filled point is a favourite
              that won (a race) or an outcome that won (a contract); an open ring is the opposite. Prices are the last trade on Polymarket at or before each
              snapshot.
            </>
          }
          table={<Table />}
        />

        <Section heading="Find a race" id="explorer">
          <p>
            Any race, by name: the eventual winner&rsquo;s price on Polymarket from a month out to election evening, and the outcome. It opens on the safe race
            whose favourite lost with the least warning.
          </p>
          <div className="mt-6">
            <Explorer
              pointsUrl={POINTS}
              raceUrl={`/data/midterm-markets/race/{id}${v_}`}
              snapshots={SNAPS.map((s, i) => ({ label: SNAP_LABELS[i]!, t: Date.parse(b.meta.snapshots[s]) / 1000 }))}
              text={EXPLORER_TEXT}
            />
          </div>
          <p className="text-meta mt-3 font-mono text-graphite">Fig. 2 · type a state or an office · arrow keys and Enter · or choose a point on the map</p>
        </Section>

        <Section heading="What was tested" id="hypotheses">
          <p>
            Three hypotheses were fixed in a pre-registration before any price was analysed, each with its three possible outcomes written out. The result
            reached one of them; the other two are left as they were written.
          </p>
          <div className="mt-6">
            <Register items={hypotheses()} reached={v} />
          </div>
        </Section>

        <Section heading="Method" id="method">
          <Annotated
            note={
              <>
                Polymarket only. {b.meta.venues[0]?.coverage_note}
              </>
            }
          >
            <p>
              The study covers <Num k="meta.counts.races" f="int" /> Senate, House and governor races and <Num k="meta.counts.contracts" f="int" /> outcome contracts
              on Polymarket that settled to exactly zero or a dollar. <Num k="meta.counts.excluded" f="int" /> markets were excluded by rules written down first
              (unsettled or voided, props, chamber control, no trade in the last day), each one logged.
            </p>
          </Annotated>
          <p>
            A price at a snapshot is the last trade at or before it, with no look-ahead. The snapshots are election evening and one, seven and thirty days
            before it. A race is safe when its favourite costs <Def v={SAFE} f="cents" /> or more and contested when it costs under{' '}
            <Def v={CONTESTED} f="cents" />; races in between are reported but belong to neither group, so the two stay clearly apart.
          </p>
          <p>
            Accuracy counts one forecast a race, with a Wilson <Def v={CI_LEVEL} f="pct0" /> interval. Calibration and the Brier score count one forecast an
            outcome contract, in ten equal price bins. H2 is a Spiegelhalter test on the contested contracts, with its power stated beside it; H3 is a bootstrap
            of the difference in Brier scores between the thinnest and thickest thirds by volume.
          </p>
          <Annotated
            note={
              <>
                Raw prices were cached, unexamined, just before the tag: Polymarket&rsquo;s fine-grained history expires. The pre-registration records it.
              </>
            }
          >
            <p>
              The pre-registration was frozen as the tag <span className="font-mono text-[0.9em]" data-num="tag">{tag ?? 'prereg-v1'}</span> before any price was analysed;
              later changes would be listed as deviations, and there are none. Twenty races were checked by hand against reported results, and every
              settlement matched.
            </p>
          </Annotated>
          <p>
            Kalshi lists most of these races too, and its own tallies are among the reports above. Its data terms do not allow this use, so it is cited and
            not measured.
          </p>
        </Section>

        <Meta
          rows={[
            ['research', <a key="r" href={RESEARCH_REPO}>github.com/dudailia/midterm-markets</a>],
            ['commit', <span key="c" className="break-all" data-num="commit">{b.meta.research_commit}</span>],
            ['bundle', <span key="s" className="break-all" data-num="commit">sha256 {sha256}</span>],
            ['data pulled', <span key="d" data-num="date">{day(b.meta.data_pulled_at)}</span>],
            ['page', <a key="p" href="https://github.com/dudailia/iliaduda-site/tree/main/lib/midterm">lib/midterm</a>],
          ]}
        />
      </article>
    </Shell>
  )
}
