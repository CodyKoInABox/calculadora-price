import { useId } from 'react'
import CurveEditor from './CurveEditor'
import InterestField from './InterestField'
import MoneyField from './MoneyField'
import TermField from './TermField'
import { downPaymentHint } from '../formHints'
import { curvePresets } from '../engine/math'

const SYSTEM_OPTIONS = [
  { id: 'price', label: 'Price' },
  { id: 'sac', label: 'SAC' },
  { id: 'growing', label: 'Curva' }
]

export default function FinancingFields({ value, onChange }) {
  const propertyId = useId()
  const downId = useId()
  const monthsId = useId()
  const interestId = useId()
  const firstDueId = useId()
  const systemLabelId = useId()

  return (
    <>
      <MoneyField
        id={propertyId}
        label="Valor do bem"
        value={value.propertyValue}
        onChange={propertyValue => onChange({ propertyValue })}
      />

      <MoneyField
        id={downId}
        label="Entrada"
        value={value.downPayment}
        onChange={downPayment => onChange({ downPayment })}
        hint={downPaymentHint(value.propertyValue, value.downPayment)}
      />

      <div className="field-row">
        <TermField id={monthsId} value={value.months} onChange={months => onChange({ months })} />
        <InterestField
          id={interestId}
          interest={value.interest}
          ratePeriod={value.ratePeriod}
          onInterestChange={interest => onChange({ interest })}
          onPeriodChange={(ratePeriod, interest) => onChange({ ratePeriod, interest })}
        />
      </div>

      <div className="field">
        <span className="field-label" id={systemLabelId}>Sistema de amortização</span>
        <div className="segmented segmented-3" role="group" aria-labelledby={systemLabelId}>
          {SYSTEM_OPTIONS.map(option => (
            <button
              key={option.id}
              type="button"
              className={value.system === option.id ? 'active' : ''}
              aria-pressed={value.system === option.id}
              onClick={() => onChange({ system: option.id })}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {value.system === 'growing' && (
        <div className="field">
          <CurveEditor
            controls={value.curveControls}
            activePreset={value.activePreset}
            onChange={(curveControls, activePreset) => onChange({ curveControls, activePreset })}
            onPreset={id => onChange({ curveControls: [...curvePresets[id]], activePreset: id })}
          />
        </div>
      )}

      <div className="field">
        <label htmlFor={firstDueId}>Data da primeira parcela</label>
        <input
          id={firstDueId}
          type="date"
          value={value.firstDue}
          onChange={e => onChange({ firstDue: e.target.value })}
        />
        <p className="field-hint">O contrato começa um mês antes desta data.</p>
      </div>
    </>
  )
}
