import { openPage } from '../pageUrl'
import { parseMoney } from '../engine/math'
import { pageParamsFromSimulator } from '../pageLinks'

/** Atalhos do resultado para Antecipação e Cobrança, já com este financiamento preenchido. */
export default function SimulatorLinks({ state }) {
  const params = pageParamsFromSimulator(state)
  const costs = state.costInputs || {}
  const hasCosts = ['upfront', 'monthlyAdmin', 'mipMonthly', 'dfiAnnual'].some(key => parseMoney(costs[key]) > 0) || costs.iof === '1'
  const partial = state.balloonEnabled || hasCosts
  return (
    <div className="simulator-links">
      <span className="simulator-links-label">Usar este financiamento em</span>
      <div className="simulator-links-buttons">
        <button type="button" className="btn-small" onClick={() => openPage('#antecipacao', params)}>
          Antecipar parcelas
        </button>
        <button type="button" className="btn-small" onClick={() => openPage('#cobranca', params)}>
          Simular atraso
        </button>
      </div>
      {partial && (
        <p className="footnote">Vão valor, entrada, prazo, taxa e sistema. Parcelas intermediárias, seguros e taxas ficam de fora.</p>
      )}
    </div>
  )
}
