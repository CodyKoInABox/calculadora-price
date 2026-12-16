import { useId, useState } from 'react'
import { brl, percentAa } from '../format'
import { compareAmortizeInvestWealth, DEFAULT_INVEST_INPUTS, parseInvestRate } from '../engine/invest'

const sanitizePercent = raw => raw.replace(/[^0-9.,]/g, '')

function breakEvenText(data) {
  if (Number.isNaN(data.breakEvenAnnual)) return 'Nenhum rendimento até 100% a.a. faz investir superar amortizar.'
  if (data.breakEvenAnnual === 0) return 'Qualquer rendimento positivo faz investir superar amortizar.'
  return `Investir só compensa com rendimento acima de ${percentAa(data.breakEvenAnnual)}${data.taxed ? ' bruto (antes do IR)' : ''}.`
}

/**
 * "Amortizar ou investir?": aparece recolhido quando há pagamentos extras.
 * Compara o patrimônio no fim do contrato com os mesmos fluxos de caixa (compareAmortizeInvestWealth).
 */
export default function InvestPanel({ result }) {
  const [inputs, setInputs] = useState(DEFAULT_INVEST_INPUTS)
  const rateId = useId()
  const exemptId = useId()
  if (!result?.noExtras || !(result.totalBalloon > 0)) return null
  const data = compareAmortizeInvestWealth({
    result,
    baseResult: result.noExtras,
    annualRate: parseInvestRate(inputs.rate),
    taxed: inputs.taxed
  })
  if (!data) return null
  const amortizeWins = data.winner === 'amortize'

  return (
    <details className="panel invest-panel">
      <summary>
        <span>
          <strong className="panel-title">Amortizar ou investir?</strong>
          <small>
            {amortizeWins ? 'Amortizar' : 'Investir'} deixa {brl.format(Math.abs(data.difference))} a mais no fim, com rendimento de {inputs.rate || 0}% a.a.
          </small>
        </span>
      </summary>
      <div className="invest-body">
        <div className="field-row">
          <div className="field">
            <label htmlFor={rateId}>Rendimento do investimento</label>
            <div className="input-wrap">
              <input
                id={rateId}
                className="has-suffix"
                inputMode="decimal"
                value={inputs.rate}
                onChange={e => setInputs(prev => ({ ...prev, rate: sanitizePercent(e.target.value) }))}
              />
              <span className="suffix">% a.a.</span>
            </div>
          </div>
          <label className="invest-exempt" htmlFor={exemptId}>
            <input
              id={exemptId}
              type="checkbox"
              checked={!inputs.taxed}
              onChange={e => setInputs(prev => ({ ...prev, taxed: !e.target.checked }))}
            />
            Isento de IR (LCI, LCA)
          </label>
        </div>

        <div className="invest-compare">
          <div className="metric">
            <span>Amortizando</span>
            <strong>{brl.format(data.amortizeWealth)}</strong>
            <small>Investindo o que deixa de pagar nas parcelas. Juros economizados: {brl.format(data.interestSaved)}</small>
          </div>
          <div className="metric">
            <span>Investindo os extras</span>
            <strong>{brl.format(data.investWealth)}</strong>
            <small>{brl.format(data.contributed)} aplicados{data.taxed ? ', com IR regressivo' : ', sem IR'}</small>
          </div>
        </div>

        <p className={`invest-verdict ${amortizeWins ? 'amortize' : 'invest'}`}>
          {amortizeWins ? 'Amortizar' : 'Investir'} deixa <strong>{brl.format(Math.abs(data.difference))}</strong> a mais no fim do contrato.
        </p>
        <p className="footnote">{breakEvenText(data)}</p>
        <p className="footnote">
          Patrimônio no fim do prazo, com a dívida quitada nos dois casos. Taxa de rendimento constante; seguros e taxas não entram nesta conta.
        </p>
      </div>
    </details>
  )
}
