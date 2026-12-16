export const INCOME_LIMIT_SHARE = 0.3

const round2 = value => Math.round(value * 100) / 100

/**
 * Comprometimento da renda pela parcela.
 *
 * A parcela de cada mês é a regular do motor mais seguros e taxa mensal (linhas de computeCost),
 * sem os balões, que são pagamentos planejados à parte. Os bancos olham a primeira parcela;
 * no SAC ela é a maior, mas na Curva ou com correção monetária a maior vem depois, por isso
 * os dois valores são devolvidos. O alerta compara a maior parcela com o limite (30% por padrão).
 *
 * @param {{ income: number, schedule: Array<{ payment: number }>, costRows?: Array<{ mip?: number, dfi?: number, admin?: number }>, limitShare?: number }} input
 */
export function incomeCommitment({ income, schedule, costRows = [], limitShare = INCOME_LIMIT_SHARE }) {
  if (!Number.isFinite(income) || income <= 0 || !schedule?.length) return null
  const installment = index => {
    const costs = costRows[index] || {}
    return schedule[index].payment + (costs.mip || 0) + (costs.dfi || 0) + (costs.admin || 0)
  }

  const first = round2(installment(0))
  let highest = first
  let highestMonth = schedule[0].month ?? 1
  for (let index = 1; index < schedule.length; index++) {
    const value = round2(installment(index))
    if (value > highest) {
      highest = value
      highestMonth = schedule[index].month ?? index + 1
    }
  }

  return {
    income,
    limitShare,
    first,
    highest,
    highestMonth,
    firstShare: first / income,
    highestShare: highest / income,
    overLimit: highest / income > limitShare,
    maxInstallment: round2(income * limitShare),
    minIncome: round2(highest / limitShare)
  }
}
