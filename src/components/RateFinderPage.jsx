import { useEffect, useId, useState } from 'react'
import MoneyField from './MoneyField'
import { SiteFooter } from './SiteMeta'
import { brl } from '../format'
import { parseMoney } from '../engine/math'
import { openPage, replacePageQuery } from '../pageUrl'
import { decodeRateFinder, encodeRateFinder, simulatorParamsFor, solveRateFinder } from '../rateFinderState'

const pct = (decimal, digits = 2) =>
  `${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(decimal * 100)}%`

export default function RateFinderPage() {
  const [state, setState] = useState(() => decodeRateFinder(window.location.search))
  const priceId = useId()
  const downId = useId()
  const countId = useId()
  const paymentId = useId()
  const feesId = useId()
  const patch = next => setState(prev => ({ ...prev, ...next }))

  useEffect(() => {
    const timer = setTimeout(() => replacePageQuery(encodeRateFinder(state)), 300)
    return () => clearTimeout(timer)
  }, [state])

  const result = solveRateFinder(state)
  const hasFees = !result.error && Math.abs(result.cetMonthly - result.monthlyRate) > 1e-9

  return (
    <main className="page">
      <header className="page-head">
        <h1>Descobrir a taxa de juros</h1>
        <p className="page-lead">A loja ou o banco ofereceu &quot;N vezes de R$ X&quot;? Informe o preço à vista e as parcelas para ver a taxa embutida ao mês e ao ano, o CET e quanto você paga a mais.</p>
      </header>

      <section className="workspace">
        <aside className="panel form-panel" aria-label="Dados da oferta">
          <MoneyField id={priceId} label="Preço à vista" value={state.cashPrice} onChange={value => patch({ cashPrice: value })} />
          <div className="field-row">
            <div className="field">
              <label htmlFor={countId}>Número de parcelas</label>
              <div className="input-wrap">
                <input
                  id={countId}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={600}
                  className="has-suffix"
                  value={state.installments}
                  onChange={e => patch({ installments: e.target.value })}
                />
                <span className="suffix">x</span>
              </div>
            </div>
            <MoneyField id={paymentId} label="Valor da parcela" value={state.payment} onChange={value => patch({ payment: value })} />
          </div>

          <div className="switch-line">
            <div className="switch-copy">
              <strong>Primeira parcela no ato</strong>
              <span>&quot;1 + N&quot;: a primeira é paga na compra, sem esperar 30 dias</span>
            </div>
            <label className="switch">
              <input type="checkbox" aria-label="Primeira parcela no ato" checked={state.firstAtStart} onChange={e => patch({ firstAtStart: e.target.checked })} />
              <span className="slider" />
            </label>
          </div>

          <details className="soft-details" open={Boolean(state.downPayment || state.fees) || undefined}>
            <summary>
              <span>
                Entrada e tarifas (opcional)
                <small>Entrada à parte e tarifas cobradas no ato, que entram no CET.</small>
              </span>
            </summary>
            <div className="soft-details-stack">
              <MoneyField id={downId} label="Entrada" value={state.downPayment} onChange={value => patch({ downPayment: value })} placeholder="0,00" />
              <MoneyField id={feesId} label="Tarifas pagas no ato" value={state.fees} onChange={value => patch({ fees: value })} placeholder="0,00" hint="Cadastro, seguro ou outras cobranças pagas na compra." />
            </div>
          </details>
        </aside>

        <div className="results">
          {result.error ? (
            <section className="panel empty" role="status">
              <div className="empty-icon">%</div>
              <h2 className="panel-title">Taxa não encontrada</h2>
              <p>{result.error}</p>
            </section>
          ) : (
            <section className="panel summary" aria-labelledby="rate-finder-title">
              <h2 id="rate-finder-title" className="sr-only">Taxa encontrada</h2>
              <div className="summary-hero">
                <div className="summary-hero-main">
                  <span className="summary-hero-label">{result.zeroInterest ? 'Sem juros' : 'Taxa de juros embutida'}</span>
                  <strong className="summary-hero-value">{pct(result.monthlyRate)} a.m.</strong>
                  <span className="summary-hero-sub">{pct(result.annualRate)} ao ano (efetiva)</span>
                </div>
              </div>
              <div className="stat-grid">
                <div className="stat">
                  <span className="stat-label">Total pago</span>
                  <strong className="stat-value">{brl.format(result.totalPaid)}</strong>
                  <small className="stat-note">À vista: {brl.format(parseMoney(state.cashPrice))}</small>
                </div>
                <div className="stat">
                  <span className="stat-label">Juros</span>
                  <strong className="stat-value">{brl.format(result.totalInterest)}</strong>
                  <small className="stat-note">{pct(result.markup, 1)} a mais que o preço à vista</small>
                </div>
                <div className="stat stat-accent">
                  <span className="stat-label">CET</span>
                  <strong className="stat-value">{pct(result.cetAnnual)} a.a.</strong>
                  <small className="stat-note">{hasFees ? `${pct(result.cetMonthly)} a.m., com as tarifas` : 'Igual à taxa: sem tarifas'}</small>
                </div>
              </div>
              <p className="footnote">
                Taxa que iguala o valor à vista (menos a entrada) às parcelas descontadas mês a mês (TIR).
                {' '}Para comparar: se você tem o dinheiro rendendo menos que {pct(result.monthlyRate)} ao mês, pagar à vista sai mais barato.
              </p>
              <div className="summary-actions">
                <button
                  type="button"
                  className="btn-small"
                  disabled={result.zeroInterest}
                  onClick={() => openPage('', simulatorParamsFor(state, result))}
                >
                  Ver tabela e gráficos no simulador
                </button>
              </div>
            </section>
          )}
        </div>
      </section>
      <SiteFooter />
    </main>
  )
}

