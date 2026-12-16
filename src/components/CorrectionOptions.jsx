import { useId } from 'react'
import { annualToMonthly } from '../engine/math'

const sanitizePercent = raw => raw.replace(/[^0-9.,]/g, '')

/** Índice anual digitado ("4,5") → decimal mensal equivalente; 0 se vazio ou inválido. */
export function indexMonthlyRate(raw) {
  const parsed = Number(String(raw ?? '').trim().replace(',', '.'))
  if (!Number.isFinite(parsed) || parsed <= 0) return 0
  return annualToMonthly(parsed / 100)
}

/** Correção monetária do saldo (TR ou IPCA estimado) para Price e SAC. */
export default function CorrectionOptions({ enabled, rate, onToggle, onRateChange }) {
  const rateId = useId()
  const monthly = indexMonthlyRate(rate)
  return (
    <div className="sacre-options">
      <div className="switch-line">
        <div className="switch-copy">
          <strong>Correção monetária (TR/IPCA)</strong>
          <span>Saldo corrigido todo mês por um índice, como nos contratos do SFH</span>
        </div>
        <label className="switch">
          <input type="checkbox" aria-label="Correção monetária" checked={enabled} onChange={e => onToggle(e.target.checked)} />
          <span className="slider" />
        </label>
      </div>
      {enabled && (
        <div className="sacre-tr">
          <div className="field">
            <label htmlFor={rateId}>Índice estimado</label>
            <div className="input-wrap">
              <input
                id={rateId}
                className="has-suffix"
                inputMode="decimal"
                placeholder="4,5"
                value={rate}
                onChange={e => onRateChange(sanitizePercent(e.target.value))}
              />
              <span className="suffix">% a.a.</span>
            </div>
            <p className="footnote">
              {monthly > 0
                ? `= ${(monthly * 100).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}% ao mês. `
                : ''}
              Taxa constante em todo o prazo (uma projeção, não o índice real). O saldo é corrigido antes dos juros e as parcelas sobem junto com o índice.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
