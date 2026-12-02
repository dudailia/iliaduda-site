import { Fragment } from 'react'
import type { Hypothesis } from '@/content/midterm-markets'
import type { Verdict } from '@/lib/midterm/types'

/**
 * The pre-written outcomes, set as a register rather than as cards (DESIGN.md: no cards): for each hypothesis, its
 * claim, then its three outcomes as they were written before the data. The one the result reached is set in ink under a
 * solid rule, with the result's numbers; the two it did not reach stay, quieter, as written, so the reader sees what
 * else the page would have said. Only `verdicts` decides which one is reached.
 */

const ORDER: readonly Verdict[] = ['supported', 'not_supported', 'inconclusive']
const NAME: Record<Verdict, string> = { supported: 'Supported', not_supported: 'Not supported', inconclusive: 'Inconclusive (low power)' }

export function Register({ items, reached }: { items: readonly Hypothesis[]; reached: Readonly<Record<string, Verdict | null>> }) {
  return (
    <div className="mm-register">
      {items.map((h) => {
        const r = reached[h.key] ?? null
        return (
          <section key={h.key} className="mm-hyp" data-hypothesis={h.key} data-reached={r ?? 'none'} aria-labelledby={`hyp-${h.key}`}>
            <h3 id={`hyp-${h.key}`} className="text-meta font-mono font-normal tracking-normal text-ink">
              {h.name}
            </h3>
            <p className="text-ink">{h.claim}</p>
            <ol className="mm-outcomes">
              {ORDER.map((v) => {
                const on = v === r
                return (
                  <li key={v} data-outcome={v} data-state={on ? 'reached' : 'not-reached'} className={on ? 'mm-outcome-on' : 'mm-outcome'}>
                    <p className="text-meta font-mono">
                      {NAME[v]}
                      <span className="text-graphite">{on ? ' · the result' : ' · written before the data'}</span>
                    </p>
                    <p className="text-note mt-1">{on ? h.outcomes[v].result() : h.outcomes[v].before}</p>
                    {on && h.note ? <p className="text-note mt-2 text-graphite">{h.note()}</p> : null}
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
      <Fragment />
    </div>
  )
}
