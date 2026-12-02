import type { ReactNode } from 'react'
import { Def, Num } from '@/components/figures/midterm/Num'
import { CONTESTED, SAFE } from '@/lib/midterm/derive'
import { day } from '@/lib/midterm/format'
import { load } from '@/lib/midterm/load'
import type { Step } from '@/components/figures/midterm/Story'
import { verdict, type Verdict } from '@/lib/midterm/types'

/**
 * The words of /midterm-markets. Every figure here is a key into the bundle (<Num>) or a definition fixed in the
 * pre-registration (<Def>); the file holds no digit of its own (tests/midterm-copy.test.ts). Plain English, sentence
 * case, no party words, no em dashes.
 */

/** The interval level the pre-registration fixes (Wilson, 95%). */
export const CI_LEVEL = 0.95

const b = () => load().bundle

/** The snapshot labels, T minus days, as the pre-registration names them. */
export const SNAP_LABELS = ['T−30', 'T−7', 'T−1', 'T−0'] as const

function Press() {
  const items = b().meta.press_context
  return (
    <ul className="mm-press" data-quoted="press">
      {items.map((p) => (
        <li key={p.url}>
          {p.claim_paraphrase}{' '}
          <a href={p.url} rel="noopener">
            {p.source_name}
          </a>
          , <span data-num="date">{p.date.length > 7 ? day(p.date) : monthOf(p.date)}</span>.
        </li>
      ))}
    </ul>
  )
}

/** The research repo's own label for a number outside the pre-registration, set beside every such number. */
export function PostHocLabel() {
  return <span className="mm-posthoc">({b().post_hoc?.label})</span>
}

const monthOf = (ym: string) => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** "6 p.m. Eastern on 3 November 2026", from the T-0 snapshot. */
function T0() {
  const t = new Date(b().meta.snapshots.t0)
  const time = t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }).replace(':00', '').replace(' PM', ' p.m.').replace(' AM', ' a.m.')
  return (
    <span data-num="date">
      {time} Eastern on {day(b().meta.snapshots.t0)}
    </span>
  )
}

export function steps(): Step[] {
  const liq = b().liquidity
  const thinWorse = liq[0]!.brier > liq[2]!.brier
  return [
    {
      state: 'numeral',
      body: (
        <>
          <p>
            Each point in this number is one race: the <Num k="headline.accuracy_all.n" f="int" /> Senate, House and governor races of the
            2026 midterms that had a single favourite on Polymarket at <T0 />, when the first polls closed. The favourite won{' '}
            <Num k="headline.accuracy_all.value" f="pct1" /> of them. An open ring is a race the favourite lost.
          </p>
          <p className="mm-quiet-p">It is the figure the press reported:</p>
          <Press />
        </>
      ),
    },
    {
      state: 'swarm',
      body: (
        <p>
          Now each race sits at the price of its eventual winner that evening. Most were never contests: in <Num k="headline.share_safe.value" f="pct0" /> of races
          the favourite cost <Def v={SAFE} f="cents" /> or more. They pile up at the right. The few safe favourites that lost sit at the far left.
        </p>
      ),
    },
    {
      state: 'contested',
      body: (
        <>
          <p>
            Take out every race whose favourite cost <Def v={CONTESTED} f="cents" /> or more. <Num k="headline.accuracy_contested.n" f="int" /> contested races are left, and in
            them the favourite won <Num k="headline.accuracy_contested.value" f="pct1" /> of the time, against <Num k="headline.accuracy_all.value" f="pct1" /> over all races.
          </p>
          {b().post_hoc ? (
            <p data-post-hoc="">
              Their prices implied the favourites would win <Num k="post_hoc.implied_vs_actual.contested.mean_favorite_price" f="pct1" /> of these races, close
              to the <Num k="post_hoc.implied_vs_actual.contested.win_rate" f="pct1" /> they won. <PostHocLabel />
            </p>
          ) : null}
          <p>
            The band under the number is its <Def v={CI_LEVEL} f="pct0" /> interval, <Num k="headline.accuracy_contested.ci.0" f="pct1" /> to{' '}
            <Num k="headline.accuracy_contested.ci.1" f="pct1" />. The faint points, with a favourite between <Def v={CONTESTED} f="cents" /> and{' '}
            <Def v={SAFE} f="cents" />, belong to neither group, as the pre-registration fixed.
          </p>
        </>
      ),
    },
    {
      state: 'stacks',
      body: (
        <p>
          A price is a forecast for every outcome, not only the favourite. Here are the <Num k="meta.counts.contracts" f="int" /> contracts that traded in the
          last day before the vote, each a price on one outcome, filled where that outcome won. Sorted into ten bins by price, most sit near zero or near a
          dollar.
        </p>
      ),
    },
    {
      state: 'calibration',
      body: (
        <>
          <p>
            Spread each bin over the same height and its filled share is how often contracts at that price won. Where the market is calibrated, the marks
            sit on the diagonal: a price of sixty cents wins about sixty times in a hundred. Each mark is a bin&rsquo;s hit rate at its average price, with
            its <Def v={CI_LEVEL} f="pct0" /> interval.
          </p>
          <p>
            Over all contracts the Brier score is <Num k="headline.brier_all.value" f="brier" />, against <Num k="headline.brier_coinflip" f="brier" /> for a coin
            flip; in contested races it is <Num k="headline.brier_contested.value" f="brier" />. Lower is better.
          </p>
        </>
      ),
    },
    {
      state: 'time',
      tall: true,
      body: (
        <p>
          Scroll from a month out to election evening. Each race moves to its winner&rsquo;s price at {SNAP_LABELS[0]}, {SNAP_LABELS[1]}, {SNAP_LABELS[2]} and{' '}
          {SNAP_LABELS[3]}, and the faint trail behind it is its last three days of trading. The field holds still at each snapshot, where every point sits
          on that day&rsquo;s price.
        </p>
      ),
    },
    {
      state: 'liquidity',
      body: (
        <p>
          The contested races&rsquo; contracts again, in three equal groups by their last day&rsquo;s trading volume, the thinnest on top, each point sized
          by its volume. If thin markets forecast worse, the top row would score worse.{' '}
          {thinWorse ? (
            <>
              It did: a Brier score of <Num k="liquidity.0.brier" f="brier" /> against <Num k="liquidity.2.brier" f="brier" /> for the thickest third.
            </>
          ) : (
            <>
              It did not: a Brier score of <Num k="liquidity.0.brier" f="brier" /> against <Num k="liquidity.2.brier" f="brier" /> for the thickest third.
            </>
          )}{' '}
          {verdict(b().verdicts.h3) === 'inconclusive' ? (
            <>
              With <Num k="liquidity.0.n" f="int" /> contracts in a group, the test fixed in advance cannot tell them apart.
            </>
          ) : null}
        </p>
      ),
    },
  ]
}

/** The pre-written outcomes for each hypothesis, as the pre-registration has them. */
export interface Hypothesis {
  readonly key: 'h1' | 'h2' | 'h3'
  readonly name: string
  readonly claim: string
  /** Each outcome: the sentence written before the data, and the one printed with the result if it is reached. */
  readonly outcomes: Readonly<Record<Verdict, { readonly before: string; readonly result: () => ReactNode }>>
  /** Beside the result: the power note (H2). */
  readonly note?: () => ReactNode
}

export function hypotheses(): Hypothesis[] {
  return [
    {
      key: 'h1',
      name: 'H1',
      claim: 'The headline is mostly safe seats: most races are safe at election evening, and the favourite wins less often in contested races than overall.',
      outcomes: {
        supported: {
          before: 'Supported: most races are safe, and contested accuracy is lower than overall accuracy.',
          result: () => (
            <>
              Supported. <Num k="headline.share_safe.value" f="pct1" /> of races were safe. In contested races the favourite won{' '}
              <Num k="headline.accuracy_contested.value" f="pct1" /> (<Def v={CI_LEVEL} f="pct0" /> interval <Num k="headline.accuracy_contested.ci.0" f="pct1" /> to{' '}
              <Num k="headline.accuracy_contested.ci.1" f="pct1" />), against <Num k="headline.accuracy_all.value" f="pct1" /> over all races.
            </>
          ),
        },
        not_supported: {
          before: 'Not supported: safe races are not the majority, or contested accuracy is no lower than overall.',
          result: () => (
            <>
              Not supported. <Num k="headline.share_safe.value" f="pct1" /> of races were safe; contested accuracy was <Num k="headline.accuracy_contested.value" f="pct1" />{' '}
              against <Num k="headline.accuracy_all.value" f="pct1" /> overall.
            </>
          ),
        },
        inconclusive: {
          before: 'Inconclusive (low power): too few contested races to tell the two rates apart.',
          result: () => (
            <>
              Inconclusive. Contested accuracy <Num k="headline.accuracy_contested.value" f="pct1" />, interval <Num k="headline.accuracy_contested.ci.0" f="pct1" /> to{' '}
              <Num k="headline.accuracy_contested.ci.1" f="pct1" />.
            </>
          ),
        },
      },
    },
    {
      key: 'h2',
      name: 'H2',
      claim: 'Calibration where it counted: in contested races, a price of p wins about p of the time (a Spiegelhalter test on the contested contracts).',
      outcomes: {
        supported: {
          before: 'Supported: the test finds no miscalibration, and it had the power to find one of the stated size.',
          result: () => (
            <>
              Supported: no miscalibration found in <Num k="headline.brier_contested.n" f="int" /> contested contracts.
            </>
          ),
        },
        not_supported: {
          before: 'Not supported: the test rejects calibration in contested races.',
          result: () => (
            <>
              Not supported: the test rejects calibration in <Num k="headline.brier_contested.n" f="int" /> contested contracts.
            </>
          ),
        },
        inconclusive: {
          before: 'Inconclusive (low power): no miscalibration found, but the sample could only have found a large one.',
          result: () => (
            <>
              Inconclusive (low power). The test finds no miscalibration in <Num k="headline.brier_contested.n" f="int" /> contested contracts, but it could only
              detect prices pulled about <Num k="power.h2_mde" f="cents" /> or more toward an even chance.
            </>
          ),
        },
      },
      // The research repository's own sentence, as the bundle gives it.
      note: () => <span data-quoted="power">{b().power.note}</span>,
    },
    {
      key: 'h3',
      name: 'H3',
      claim: 'Thin markets are worse: the thinnest third of contested contracts by volume has a higher Brier score than the thickest third (a bootstrap of the difference).',
      outcomes: {
        supported: {
          before: 'Supported: the thinnest third scores worse, and the bootstrap interval for the difference excludes zero.',
          result: () => (
            <>
              Supported: Brier <Num k="liquidity.0.brier" f="brier" /> for the thinnest third against <Num k="liquidity.2.brier" f="brier" /> for the thickest.
            </>
          ),
        },
        not_supported: {
          before: 'Not supported: the thinnest third scores no worse than the thickest.',
          result: () => (
            <>
              Not supported: Brier <Num k="liquidity.0.brier" f="brier" /> for the thinnest third against <Num k="liquidity.2.brier" f="brier" /> for the thickest.
            </>
          ),
        },
        inconclusive: {
          before: 'Inconclusive (low power): the interval for the difference is too wide to call.',
          result: () => (
            <>
              Inconclusive (low power). Brier <Num k="liquidity.0.brier" f="brier" /> for the thinnest third against <Num k="liquidity.2.brier" f="brier" /> for the
              thickest, with <Num k="liquidity.0.n" f="int" /> contracts in each group: too few to tell them apart.
            </>
          ),
        },
      },
    },
  ]
}

/** Method: what was added after the results, each number beside the research repo's post-hoc label. */
export function PostHoc() {
  const ph = b().post_hoc
  if (!ph) return null
  const rows = [
    ['safe', 'Safe'],
    ['between', 'Between'],
    ['contested', 'Contested'],
  ] as const
  return (
    <>
      <p className="mm-quiet-p" data-post-hoc="" data-quoted="post-hoc">
        {ph.note}
      </p>
      <p data-post-hoc="">
        Counted once a race, with each contested race&rsquo;s favourite on election evening as its one forecast, H2&rsquo;s test gives z ={' '}
        <Num k="post_hoc.h2_per_race.z" f="z" /> (p = <Num k="post_hoc.h2_per_race.p_value" f="dec2" />) over <Num k="post_hoc.h2_per_race.n" f="int" /> races. With
        so few it could detect only prices pulled about <Num k="post_hoc.h2_per_race.mde" f="cents" /> or more toward an even chance
        {ph.h2_per_race.verdict_unchanged ? ', so H2 stays inconclusive.' : '.'} <PostHocLabel />
      </p>
      <table className="mm-ph-table" data-post-hoc="">
        <caption>
          What the favourites&rsquo; prices implied, against how often they won, at election evening <PostHocLabel />
        </caption>
        <thead>
          <tr>
            <th scope="col">Group</th>
            <th scope="col" className="mm-num">
              Races
            </th>
            <th scope="col" className="mm-num">
              Implied
            </th>
            <th scope="col" className="mm-num">
              Won
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([k, name]) => (
            <tr key={k}>
              <th scope="row">{name}</th>
              <td className="mm-num">
                <Num k={`post_hoc.implied_vs_actual.${k}.n`} f="int" />
              </td>
              <td className="mm-num">
                <Num k={`post_hoc.implied_vs_actual.${k}.mean_favorite_price`} f="pct1" />
              </td>
              <td className="mm-num">
                <Num k={`post_hoc.implied_vs_actual.${k}.win_rate`} f="pct1n" />
                <span className="mm-ph-ci">
                  <Num k={`post_hoc.implied_vs_actual.${k}.ci.0`} f="pct1n" /> to <Num k={`post_hoc.implied_vs_actual.${k}.ci.1`} f="pct1n" />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

export const EXPLORER_TEXT = {
  find: 'Search by state or office',
  placeholder: 'Ohio Senate, Texas, House',
  none: 'No race by that name',
  won: 'Won',
  favourite: 'favourite at',
  safe: 'safe race',
  contested: 'contested race',
  between: 'neither safe nor contested',
  tie: 'no single favourite',
  hint: 'Every race at its winner’s price on election evening; choose a point to read its race',
  lost: 'Favourite lost',
} as const

export const OVERLAY_TEXT = {
  priceAxis: 'eventual winner’s price, election evening',
  safe: 'safe, favourite won',
  upsets: 'safe, favourite lost',
  wonAxis: 'share that won',
  diagonal: 'calibrated',
  lanes: ['thinnest third', 'middle third', 'thickest third'] as const,
  brier: 'Brier',
  contractsAxis: 'contract price on election evening, ten bins',
  contractAxis: 'contract price, election evening',
}
