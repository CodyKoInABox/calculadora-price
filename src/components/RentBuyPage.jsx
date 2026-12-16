import { useEffect, useId, useState } from 'react'
import InterestField from './InterestField'
import MoneyField from './MoneyField'
import TermField from './TermField'
import { SiteFooter } from './SiteMeta'
import { brl } from '../format'
import { replacePageQuery } from '../pageUrl'
import { decodeRentBuy, encodeRentBuy, solveRentBuy, yearlyRows } from '../rentBuyState'

const SYSTEMS = [
  { id: 'price', label: 'Price' },
  { id: 'sac', label: 'SAC' }
]

const percentInput = raw => raw.replace(/[^0-9.,-]/g, '')
const yearsLabel = years => (years === 1 ? '1 ano' : years + ' anos')

function PercentField({ id, label, value, onChange, hint }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <input id={id} inputMode="decimal" className="has-suffix" value={value} placeholder="0" onChange={e => onChange(percentInput(e.target.value))} />
        <span className="suffix">% a.a.</span>
      </div>
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  )
}

function leadText(month) {
  if (month == null) return 'Não passa no período'
  const years = Math.floor((month - 1) / 12)
  return 'Mês ' + month + (years ? ' (ano ' + (years + 1) + ')' : '')
}

export default function RentBuyPage() {
  const [state, setState] = useState(() => decodeRentBuy(window.location.search))
  const ids = {
    price: useId(), down: useId(), costs: useId(), months: useId(), rate: useId(), system: useId(),
    rent: useId(), rentAdjust: useId(), appreciation: useId(), invest: useId(), horizon: useId(), owner: useId()
  }
  const patch = next => setState(prev => ({ ...prev, ...next }))

  useEffect(() => {
    const timer = setTimeout(() => replacePageQuery(encodeRentBuy(state)), 300)
    return () => clearTimeout(timer)
  }, [state])

  const result = solveRentBuy(state)
  const ok = !result.error
  const years = Number(state.horizonYears)
  const winnerLabel = !ok ? '' : result.winner === 'buy' ? 'Comprar sai na frente' : result.winner === 'rent' ? 'Alugar e investir sai na frente' : 'Empate'

  return (
    <main className="page">
      <header className="page-head">
        <h1>Alugar ou comprar?</h1>
        <p className="page-lead">Compare o patrimônio de quem compra financiado com o de quem aluga e investe a diferença, com as mesmas premissas e o mesmo dinheiro nos dois casos.</p>
      </header>

      <section className="workspace">
        <aside className="panel form-panel" aria-label="Dados de alugar ou comprar">
          <h2 className="step-title"><span className="step-num" aria-hidden="true">1</span>Comprar</h2>
          <p className="panel-subtitle">O imóvel e o financiamento.</p>
          <MoneyField id={ids.price} label="Valor do imóvel" value={state.price} onChange={price => patch({ price })} />
          <MoneyField id={ids.down} label="Entrada" value={state.down} onChange={down => patch({ down })} placeholder="0,00" />
          <MoneyField id={ids.costs} label="Custos de compra" value={state.purchaseCosts} onChange={purchaseCosts => patch({ purchaseCosts })} placeholder="0,00" hint="ITBI, escritura e registro: em geral de 3% a 5% do valor." />
          <div className="field-row">
            <TermField id={ids.months} value={state.months} onChange={months => patch({ months })} />
            <InterestField
              id={ids.rate}
              interest={state.rate}
              ratePeriod={state.ratePeriod}
              onInterestChange={rate => patch({ rate })}
              onPeriodChange={(ratePeriod, rate) => patch({ ratePeriod, rate })}
            />
          </div>
          <div className="field">
            <span className="field-label" id={ids.system}>Sistema</span>
            <div className="segmented" role="group" aria-labelledby={ids.system}>
              {SYSTEMS.map(option => (
                <button key={option.id} type="button" className={state.mode === option.id ? 'active' : ''} aria-pressed={state.mode === option.id} onClick={() => patch({ mode: option.id })}>
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <h2 className="step-title"><span className="step-num" aria-hidden="true">2</span>Alugar</h2>
          <p className="panel-subtitle">Um imóvel equivalente.</p>
          <div className="field-row">
            <MoneyField id={ids.rent} label="Aluguel" value={state.rent} onChange={rent => patch({ rent })} />
            <PercentField id={ids.rentAdjust} label="Reajuste anual" value={state.rentAdjust} onChange={rentAdjust => patch({ rentAdjust })} />
          </div>

          <h2 className="step-title"><span className="step-num" aria-hidden="true">3</span>Premissas</h2>
          <p className="panel-subtitle">Valem para os dois lados. Mude e veja o quanto o resultado depende delas.</p>
          <div className="field-row">
            <PercentField id={ids.appreciation} label="Valorização do imóvel" value={state.appreciation} onChange={appreciation => patch({ appreciation })} />
            <PercentField id={ids.invest} label="Rendimento dos investimentos" value={state.investReturn} onChange={investReturn => patch({ investReturn })} hint="Já sem IR." />
          </div>
          <div className="field">
            <label htmlFor={ids.horizon}>Comparar depois de</label>
            <div className="input-wrap">
              <input id={ids.horizon} type="number" inputMode="numeric" min={1} max={50} className="has-suffix" value={state.horizonYears} onChange={e => patch({ horizonYears: e.target.value })} />
              <span className="suffix">anos</span>
            </div>
          </div>
          <details className="soft-details" open={Boolean(state.ownerCosts) || undefined}>
            <summary>
              <span>
                Custos de quem compra
                <small>IPTU, condomínio e manutenção que o inquilino não pagaria.</small>
              </span>
            </summary>
            <div className="soft-details-stack">
              <MoneyField id={ids.owner} label="Por mês" value={state.ownerCosts} onChange={ownerCosts => patch({ ownerCosts })} placeholder="0,00" />
            </div>
          </details>
        </aside>

        <div className="results">
          {!ok ? (
            <section className="panel empty" role="status">
              <div className="empty-icon">⌂</div>
              <h2 className="panel-title">Comparação indisponível</h2>
              <p>{result.error}</p>
            </section>
          ) : (
            <section className="panel summary" aria-labelledby="rent-buy-title">
              <h2 id="rent-buy-title" className="sr-only">Resultado de alugar ou comprar</h2>
              <div className="summary-hero">
                <div className="summary-hero-main">
                  <span className="summary-hero-label">{winnerLabel} em {yearsLabel(years)}</span>
                  <strong className="summary-hero-value">{brl.format(Math.abs(result.difference))}</strong>
                  <span className="summary-hero-sub">de diferença no patrimônio, com estas premissas.</span>
                </div>
              </div>
              <div className="stat-grid">
                <div className="stat">
                  <span className="stat-label">Patrimônio comprando</span>
                  <strong className="stat-value">{brl.format(result.buyerWealth)}</strong>
                  <small className="stat-note">Imóvel {brl.format(result.propertyValue)} − saldo {brl.format(result.balance)} + investimentos</small>
                </div>
                <div className="stat">
                  <span className="stat-label">Patrimônio alugando</span>
                  <strong className="stat-value">{brl.format(result.renterWealth)}</strong>
                  <small className="stat-note">Entrada, custos e diferenças investidos</small>
                </div>
                <div className="stat stat-accent">
                  <span className="stat-label">Comprar passa à frente</span>
                  <strong className="stat-value">{leadText(result.buyLeadMonth)}</strong>
                  <small className="stat-note">{result.financed ? '1ª parcela ' + brl.format(result.firstPayment) : 'Compra à vista'} · aluguel {brl.format(result.months[0].rent)}</small>
                </div>
              </div>
              <p className="footnote">Pago no período: {brl.format(result.totalBuyerOutflow)} comprando (entrada, custos e parcelas) e {brl.format(result.totalRent)} de aluguel.</p>

              <div className="rent-buy-assumptions">
                <strong>Premissas desta conta</strong>
                <ul>
                  <li>As duas pessoas têm o mesmo dinheiro: quem aluga investe a entrada e os custos de compra no mês 0.</li>
                  <li>Todo mês, quem gasta menos (parcela{state.ownerCosts ? ' + custos de dono' : ''} de um lado, aluguel do outro) investe a diferença.</li>
                  <li>O aluguel é reajustado uma vez por ano. O imóvel valoriza e os investimentos rendem às taxas anuais informadas, compostas mês a mês. O rendimento já é líquido de IR.</li>
                  <li>Patrimônio de quem compra = valor do imóvel − saldo devedor + investimentos. Não entram custo de venda, seguros do financiamento, IPTU, condomínio ou manutenção (a não ser em "Custos de quem compra").</li>
                  <li>É uma estimativa: valorização e rendimento futuros são incertos.</li>
                </ul>
              </div>

              <details className="soft-details rent-buy-years">
                <summary><span>Ano a ano</span></summary>
                <div className="table-wrap">
                  <table>
                    <caption className="sr-only">Patrimônio no fim de cada ano</caption>
                    <thead>
                      <tr><th scope="col">Ano</th><th scope="col">Aluguel</th><th scope="col">Imóvel</th><th scope="col">Saldo devedor</th><th scope="col">Comprando</th><th scope="col">Alugando</th></tr>
                    </thead>
                    <tbody>
                      {yearlyRows(result.months).map(row => (
                        <tr key={row.year}>
                          <th scope="row">{row.year}</th>
                          <td>{brl.format(row.rent)}</td>
                          <td>{brl.format(row.propertyValue)}</td>
                          <td>{brl.format(row.balance)}</td>
                          <td>{brl.format(row.buyerWealth)}</td>
                          <td>{brl.format(row.renterWealth)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </section>
          )}
        </div>
      </section>
      <SiteFooter />
    </main>
  )
}
