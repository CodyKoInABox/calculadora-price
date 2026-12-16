import { brl, number } from '../format'
import { incomeCommitment } from '../engine/income'

const pct = value => `${number.format(value * 100).replace(/,00$/, '')}%`

/** Quanto da renda a parcela compromete, com alerta acima de 30%. */
export default function IncomeCommitment({ income, result }) {
  const data = incomeCommitment({ income, schedule: result?.schedule, costRows: result?.cost?.rows })
  if (!data) return null
  const varies = data.highest - data.first >= 0.05
  const withCosts = result.cost?.rows?.some(row => row.mip || row.dfi || row.admin)
  return (
    <div className={`income-commitment${data.overLimit ? ' is-over' : ''}`} role="status">
      <strong>
        {varies
          ? `A maior parcela compromete ${pct(data.highestShare)} da renda`
          : `A parcela compromete ${pct(data.firstShare)} da renda`}
      </strong>
      <span>
        {varies
          ? `${brl.format(data.highest)} no mês ${data.highestMonth} (a primeira, ${brl.format(data.first)}, é ${pct(data.firstShare)})`
          : brl.format(data.first)}
        {withCosts ? ' com seguros e taxa' : ''} sobre renda de {brl.format(data.income)}.
      </span>
      {data.overLimit && (
        <span>
          Acima de 30%: os bancos costumam limitar a parcela a 30% da renda bruta ({brl.format(data.maxInstallment)}). Renda mínima para esta parcela: cerca de {brl.format(data.minIncome)}.
        </span>
      )}
    </div>
  )
}
