import { useId } from 'react'
import { annualToMonthly, monthlyToAnnual } from '../engine/math'
import { formatRatePct, formatRatePctLabel } from '../appState'

export default function InterestField({ id, interest, ratePeriod, onInterestChange, onPeriodChange }) {
  const hintId = useId()
  const period = ratePeriod === 'aa' ? 'aa' : 'am'
  const i = Math.max(0, Number(interest) || 0) / 100
  const equiv = period === 'aa' ? annualToMonthly(i) : monthlyToAnnual(i)
  const equivUnit = period === 'aa' ? 'mês' : 'ano'

  return (
    <div className="field">
      <div className="label-row">
        <label htmlFor={id}>Juros</label>
        <div className="segmented segmented-mini rate-period" role="group" aria-label="Período da taxa">
          <button
            type="button"
            className={period === 'am' ? 'active' : ''}
            aria-pressed={period === 'am'}
            title="Taxa ao mês"
            onClick={() => {
              if (period === 'am') return
              onPeriodChange('am', formatRatePct(annualToMonthly(i)))
            }}
          >
            Mês
          </button>
          <button
            type="button"
            className={period === 'aa' ? 'active' : ''}
            aria-pressed={period === 'aa'}
            title="Taxa ao ano"
            onClick={() => {
              if (period === 'aa') return
              onPeriodChange('aa', formatRatePct(monthlyToAnnual(i)))
            }}
          >
            Ano
          </button>
        </div>
      </div>
      <div className="input-wrap">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={interest}
          min={0}
          step={0.01}
          className="has-suffix"
          aria-describedby={hintId}
          onChange={e => onInterestChange(e.target.value)}
        />
        <span className="suffix">{period === 'aa' ? '% a.a.' : '% a.m.'}</span>
      </div>
      <p id={hintId} className="field-hint rate-equiv">≈ {formatRatePctLabel(equiv)}% ao {equivUnit} (efetivo)</p>
    </div>
  )
}
