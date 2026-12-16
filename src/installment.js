import { incomeCommitment } from './engine/income'

const round2 = value => Math.round(value * 100) / 100

/**
 * O que a pessoa paga num mês: prestação (juros + amortização) mais seguros
 * MIP/DFI e taxa de administração, quando informados.
 * `result` é a saída do motor com `cost` (computeCost); `index` é a linha da tabela.
 */
export function installmentAt(result, index) {
  const row = result?.schedule?.[index]
  if (!row) return null
  const charges = result.cost?.rows?.[index] ?? { mip: 0, dfi: 0, admin: 0 }
  const mip = charges.mip || 0
  const dfi = charges.dfi || 0
  const admin = charges.admin || 0
  const extra = round2(mip + dfi + admin)
  return { base: row.payment, mip, dfi, admin, charges: extra, total: round2(row.payment + extra) }
}

/** Soma de tudo o que sai do bolso: entrada, parcelas, extras, seguros e taxas. */
export function totalOutlay(result) {
  return round2(result.down + result.totalRegular + result.totalBalloon + (result.cost?.totalCost || 0))
}

/** Comprometimento da renda com a mesma parcela total do resumo (installmentAt). */
export function incomeCommitmentFor(result, income) {
  const installments = (result?.schedule ?? []).map((row, index) => ({ month: row.month ?? index + 1, total: installmentAt(result, index).total }))
  return incomeCommitment({ income, installments })
}
