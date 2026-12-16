import { useEffect, useId, useState } from 'react'
import InterestField from './InterestField'
import MoneyField from './MoneyField'
import TermField from './TermField'
import { SiteFooter } from './SiteMeta'
import { brl } from '../format'
import { replacePageQuery } from '../pageUrl'
import { decodeRefinance, encodeRefinance, solveRefinance } from '../refinanceState'

const SYSTEMS = [
  { id: 'price', label: 'Price' },
  { id: 'sac', label: 'SAC' }
]

const pct = decimal => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(decimal * 100) + '%'
const monthsLabel = months => (months === 1 ? '1 mês' : months + ' meses')

function SystemPicker({ value, onChange, labelId }) {
  return (
    <div className="field">
      <span className="field-label" id={labelId}>Sistema</span>
      <div className="segmented" role="group" aria-labelledby={labelId}>
        {SYSTEMS.map(option => (
          <button key={option.id} type="button" className={value === option.id ? 'active' : ''} aria-pressed={value === option.id} onClick={() => onChange(option.id)}>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function percentInput(raw) {
  return raw.replace(/[^0-9.,]/g, '')
}

export default function RefinancePage() {
  const [state, setState] = useState(() => decodeRefinance(window.location.search))
  const ids = {
    balance: useId(), currentRate: useId(), currentMonths: useId(), currentSystem: useId(),
    newRate: useId(), newMonths: useId(), newSystem: useId(), upfront: useId(), financed: useId(),
    correction: useId(), discount: useId()
  }
  const patch = next => setState(prev => ({ ...prev, ...next }))

  useEffect(() => {
    const timer = setTimeout(() => replacePageQuery(encodeRefinance(state)), 300)
    return () => clearTimeout(timer)
  }, [state])

  const result = solveRefinance(state)
  const ok = !result.error
  const gain = ok && result.savings > 0
  const hasDiscount = ok && result.discountRate > 0
  const upfront = ok ? result.newTotal - result.next.totalRegular : 0

  return (
    <main className="page">
      <header className="page-head">
        <h1>Portabilidade ou refinanciamento</h1>
        <p className="page-lead">Recebeu uma proposta para levar o saldo devedor a outro banco ou renegociar a taxa? Compare a parcela, o total que ainda falta pagar e em quantos meses os custos da troca se pagam.</p>
      </header>

      <section className="workspace">
        <aside className="panel form-panel" aria-label="Dados da portabilidade">
          <h2 className="step-title"><span className="step-num" aria-hidden="true">1</span>Contrato atual</h2>
          <p className="panel-subtitle">Como está hoje, pelo extrato do banco.</p>
          <MoneyField id={ids.balance} label="Saldo devedor hoje" value={state.balance} onChange={balance => patch({ balance })} hint="Está no extrato ou no app do banco." />
          <div className="field-row">
            <TermField id={ids.currentMonths} value={state.currentMonths} onChange={currentMonths => patch({ currentMonths })} />
            <InterestField
              id={ids.currentRate}
              interest={state.currentRate}
              ratePeriod={state.currentPeriod}
              onInterestChange={currentRate => patch({ currentRate })}
              onPeriodChange={(currentPeriod, currentRate) => patch({ currentPeriod, currentRate })}
            />
          </div>
          <SystemPicker value={state.currentMode} onChange={currentMode => patch({ currentMode })} labelId={ids.currentSystem} />

          <h2 className="step-title"><span className="step-num" aria-hidden="true">2</span>Nova proposta</h2>
          <p className="panel-subtitle">O que o outro banco (ou o seu) ofereceu.</p>
          <div className="field-row">
            <TermField id={ids.newMonths} value={state.newMonths} onChange={newMonths => patch({ newMonths })} />
            <InterestField
              id={ids.newRate}
              interest={state.newRate}
              ratePeriod={state.newPeriod}
              onInterestChange={newRate => patch({ newRate })}
              onPeriodChange={(newPeriod, newRate) => patch({ newPeriod, newRate })}
            />
          </div>
          <SystemPicker value={state.newMode} onChange={newMode => patch({ newMode })} labelId={ids.newSystem} />

          <details className="soft-details" open={Boolean(state.upfront || state.financed) || undefined}>
            <summary>
              <span>
                Custos da troca
                <small>Avaliação, registro, tarifas. Pagos à vista ou somados ao novo saldo.</small>
              </span>
            </summary>
            <div className="soft-details-stack">
              <MoneyField id={ids.upfront} label="Pagos à vista" value={state.upfront} onChange={upfront => patch({ upfront })} placeholder="0,00" />
              <MoneyField id={ids.financed} label="Somados ao novo saldo" value={state.financed} onChange={financed => patch({ financed })} placeholder="0,00" />
            </div>
          </details>

          <details className="soft-details" open={Boolean(state.correction || state.discount) || undefined}>
            <summary>
              <span>
                Mais opções
                <small>Correção monetária (TR) e quanto rende o seu dinheiro.</small>
              </span>
            </summary>
            <div className="soft-details-stack">
              <div className="field">
                <label htmlFor={ids.correction}>Correção do saldo (TR ou outro índice)</label>
                <div className="input-wrap">
                  <input id={ids.correction} inputMode="decimal" className="has-suffix" value={state.correction} placeholder="0" onChange={e => patch({ correction: percentInput(e.target.value) })} />
                  <span className="suffix">% a.a.</span>
                </div>
                <p className="field-hint">A mesma nos dois contratos, como na portabilidade de financiamento imobiliário.</p>
              </div>
              <div className="field">
                <label htmlFor={ids.discount}>Rendimento do seu dinheiro</label>
                <div className="input-wrap">
                  <input id={ids.discount} inputMode="decimal" className="has-suffix" value={state.discount} placeholder="0" onChange={e => patch({ discount: percentInput(e.target.value) })} />
                  <span className="suffix">% a.a.</span>
                </div>
                <p className="field-hint">Para trazer a economia a valor de hoje. Em branco, só a soma simples.</p>
              </div>
            </div>
          </details>
        </aside>

        <div className="results">
          {!ok ? (
            <section className="panel empty" role="status">
              <div className="empty-icon">⇄</div>
              <h2 className="panel-title">Comparação indisponível</h2>
              <p>{result.error}</p>
            </section>
          ) : (
            <section className="panel summary" aria-labelledby="refinance-title">
              <h2 id="refinance-title" className="sr-only">Resultado da portabilidade</h2>
              <div className="summary-hero">
                <div className="summary-hero-main">
                  <span className="summary-hero-label">{gain ? 'Você economiza com a troca' : 'A troca custa a mais'}</span>
                  <strong className={'summary-hero-value ' + (gain ? 'refinance-gain' : 'refinance-loss')}>{brl.format(Math.abs(result.savings))}</strong>
                  <span className="summary-hero-sub">
                    Soma de tudo que ainda vai pagar, já descontados os custos da troca.
                    {hasDiscount && (result.presentValueSavings >= 0
                      ? ' Em valor de hoje: economia de ' + brl.format(result.presentValueSavings) + '.'
                      : ' Em valor de hoje: custa ' + brl.format(-result.presentValueSavings) + ' a mais.')}
                  </span>
                </div>
              </div>
              <div className="stat-grid">
                <div className="stat">
                  <span className="stat-label">{state.newMode === 'sac' || state.currentMode === 'sac' ? '1ª parcela' : 'Parcela'}</span>
                  <strong className="stat-value">{brl.format(result.newFirst)}</strong>
                  <small className="stat-note">Hoje: {brl.format(result.currentFirst)} ({result.newFirst <= result.currentFirst ? '−' : '+'}{brl.format(Math.abs(result.currentFirst - result.newFirst))})</small>
                </div>
                <div className="stat">
                  <span className="stat-label">Total que falta pagar</span>
                  <strong className="stat-value">{brl.format(result.newTotal)}</strong>
                  <small className="stat-note">No contrato atual: {brl.format(result.currentTotal)}</small>
                </div>
                <div className="stat stat-accent">
                  <span className="stat-label">Custos se pagam em</span>
                  <strong className="stat-value">
                    {!gain ? 'Não se pagam' : result.breakEvenMonth === 0 ? 'Sem custo à vista' : monthsLabel(result.breakEvenMonth)}
                  </strong>
                  <small className="stat-note">CET da proposta: {Number.isFinite(result.cetAnnual) ? pct(result.cetAnnual) + ' a.a.' : '—'}</small>
                </div>
              </div>
              {result.longerTerm && (
                <div className="curve-warning" role="status">
                  <strong>Prazo maior que o atual</strong>
                  <span>A parcela cai porque a dívida dura mais. Compare o total que falta pagar, não só a parcela.</span>
                </div>
              )}
              <details className="soft-details refinance-assumptions">
                <summary><span>Como a conta é feita</span></summary>
                <ul>
                  <li>O contrato atual segue com o saldo, a taxa e o prazo restante informados, sem amortizações extras.</li>
                  <li>O novo contrato começa no mesmo mês, sobre o saldo{state.financed ? ' mais os custos somados' : ''}.</li>
                  <li>Custos pagos à vista ({brl.format(upfront)}) saem hoje e entram no total da proposta.</li>
                  <li>"Custos se pagam em" é o primeiro mês em que a diferença acumulada das parcelas cobre os custos à vista. Se a troca custa mais no total, eles não se pagam.</li>
                  <li>O CET considera o saldo quitado como valor recebido e os custos à vista como pagos hoje. Seguros e tarifas mensais não entram.</li>
                  {hasDiscount && <li>Valor de hoje: cada diferença mensal descontada pelo rendimento informado.</li>}
                </ul>
              </details>
            </section>
          )}
        </div>
      </section>
      <SiteFooter />
    </main>
  )
}
