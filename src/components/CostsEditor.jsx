import { useId } from 'react'
import { formatMoneyInput } from '../format'
import { DEFAULT_IOF_INPUTS } from '../charges'

function sanitizePercent(raw) {
  return raw.replace(/[^0-9.,]/g, '')
}

export default function CostsEditor({ values, onChange, canFinance = true }) {
  const upfrontId = useId()
  const adminId = useId()
  const mipId = useId()
  const dfiId = useId()
  const iofDailyId = useId()
  const iofFixedId = useId()
  const iofOn = values.iof === '1'
  const financeOn = values.financeCharges === '1'

  return (
    <details className="soft-details">
      <summary>
        <span>
          Seguros e taxas
          <small>Entram no CET. Só mudam a parcela se forem financiados.</small>
        </span>
      </summary>
      <div className="soft-details-grid">
        <div className="field">
          <label htmlFor={upfrontId}>Tarifas iniciais</label>
          <div className="input-wrap">
            <span className="prefix">R$</span>
            <input
              id={upfrontId}
              className="has-prefix"
              inputMode="decimal"
              placeholder="0,00"
              value={values.upfront}
              onChange={e => onChange({ upfront: formatMoneyInput(e.target.value) })}
            />
          </div>
          <p className="footnote">Avaliação, registro e cartório. Pagas uma vez.</p>
        </div>

        <div className="field">
          <label htmlFor={adminId}>Taxa de administração</label>
          <div className="input-wrap">
            <span className="prefix">R$</span>
            <input
              id={adminId}
              className="has-prefix"
              inputMode="decimal"
              placeholder="0,00"
              value={values.monthlyAdmin}
              onChange={e => onChange({ monthlyAdmin: formatMoneyInput(e.target.value) })}
            />
            <span className="suffix">/mês</span>
          </div>
        </div>

        <div className="field">
          <label htmlFor={mipId}>MIP</label>
          <div className="input-wrap">
            <input
              id={mipId}
              className="has-suffix"
              inputMode="decimal"
              placeholder="0"
              value={values.mipMonthly}
              onChange={e => onChange({ mipMonthly: sanitizePercent(e.target.value) })}
            />
            <span className="suffix">% a.m.</span>
          </div>
          <p className="footnote">Sobre o saldo devedor. Diminui com as amortizações.</p>
        </div>

        <div className="field">
          <label htmlFor={dfiId}>DFI</label>
          <div className="input-wrap">
            <input
              id={dfiId}
              className="has-suffix"
              inputMode="decimal"
              placeholder="0"
              value={values.dfiAnnual}
              onChange={e => onChange({ dfiAnnual: sanitizePercent(e.target.value) })}
            />
            <span className="suffix">% a.a.</span>
          </div>
          <p className="footnote">Sobre o valor do imóvel.</p>
        </div>
      </div>

      <div className="soft-details-stack">
        <div className="switch-line">
          <div className="switch-copy">
            <strong>IOF</strong>
            <span>Imposto do crédito para pessoa física. Financiamento habitacional (SFH) é isento.</span>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              aria-label="IOF"
              checked={iofOn}
              onChange={e => onChange(e.target.checked
                ? { iof: '1', iofDaily: values.iofDaily || DEFAULT_IOF_INPUTS.iofDaily, iofFixed: values.iofFixed || DEFAULT_IOF_INPUTS.iofFixed }
                : { iof: '' })}
            />
            <span className="slider" />
          </label>
        </div>

        {iofOn && (
          <div className="soft-details-grid">
            <div className="field">
              <label htmlFor={iofDailyId}>IOF diário</label>
              <div className="input-wrap">
                <input
                  id={iofDailyId}
                  className="has-suffix"
                  inputMode="decimal"
                  value={values.iofDaily ?? ''}
                  onChange={e => onChange({ iofDaily: sanitizePercent(e.target.value) })}
                />
                <span className="suffix">% ao dia</span>
              </div>
              <p className="footnote">Sobre cada amortização, até 365 dias (mês de 30 dias).</p>
            </div>
            <div className="field">
              <label htmlFor={iofFixedId}>IOF fixo</label>
              <div className="input-wrap">
                <input
                  id={iofFixedId}
                  className="has-suffix"
                  inputMode="decimal"
                  value={values.iofFixed ?? ''}
                  onChange={e => onChange({ iofFixed: sanitizePercent(e.target.value) })}
                />
                <span className="suffix">%</span>
              </div>
              <p className="footnote">Uma vez, sobre o valor liberado.</p>
            </div>
          </div>
        )}

        {canFinance && <div className="switch-line">
          <div className="switch-copy">
            <strong>Financiar tarifas e IOF</strong>
            <span>Somados ao valor financiado: nada é pago no ato, mas a parcela sobe. Só no cálculo direto.</span>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              aria-label="Financiar tarifas e IOF"
              checked={financeOn}
              onChange={e => onChange({ financeCharges: e.target.checked ? '1' : '' })}
            />
            <span className="slider" />
          </label>
        </div>}
      </div>
    </details>
  )
}
