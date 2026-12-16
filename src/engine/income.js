export const INCOME_LIMIT_SHARE = 0.3

const round2 = value => Math.round(value * 100) / 100

/**
 * Comprometimento da renda pela parcela.
 *
 * Recebe a parcela total de cada mês (prestação + seguros + taxa mensal, a mesma do resumo; ver
 * installmentAt em src/installment.js), sem os balões, que são pagamentos planejados à parte.
 * Os bancos olham a primeira parcela;
 * no SAC ela é a maior, mas na Curva ou com correção monetária a maior vem depois, por isso
 * os dois valores são devolvidos. O alerta compara a maior parcela com o limite (30% por padrão).
 *
 * @param {{ income: number, installments: Array<{ month: number, total: number }>, limitShare?: number }} input
 */
export function incomeCommitment({ income, installments, limitShare = INCOME_LIMIT_SHARE }) {
  if (!Number.isFinite(income) || income <= 0 || !installments?.length) return null

  const first = round2(installments[0].total)
  let highest = first
  let highestMonth = installments[0].month
  for (const row of installments.slice(1)) {
    const value = round2(row.total)
    if (value > highest) {
      highest = value
      highestMonth = row.month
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
