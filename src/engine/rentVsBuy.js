import { annualToMonthly } from './math'

const MAX_MONTHS = 600
const round2 = value => Math.round(value * 100) / 100

/**
 * Alugar e investir a diferença × comprar financiado, num horizonte de meses.
 *
 * Premissas (mostradas na tela):
 * - As duas pessoas têm o mesmo dinheiro e a mesma sobra mensal. Quem compra gasta entrada +
 *   custos de compra (ITBI, escritura, registro) no mês 0; quem aluga investe esse valor.
 * - Todo mês, quem gasta menos (parcela + seguros + balões de um lado, aluguel do outro) investe
 *   a diferença no fim do mês.
 * - Aluguel reajustado uma vez por ano (mês 13, 25, …). Imóvel valoriza a uma taxa anual efetiva,
 *   composta mês a mês. Rendimento informado já líquido de IR.
 * - Patrimônio de quem compra = valor do imóvel − saldo devedor + investimentos.
 *   Patrimônio de quem aluga = investimentos. Sem custo de venda, IPTU, condomínio ou manutenção
 *   (podem entrar em ownerMonthlyCosts).
 *
 * @param {{ propertyPrice: number, down: number, purchaseCosts?: number, schedule: Array<{ payment: number, balloon?: number, balance: number }>, costRows?: Array<{ mip?: number, dfi?: number, admin?: number }>, rent: number, rentAdjustAnnual?: number, appreciationAnnual?: number, investReturnAnnual?: number, horizonMonths: number, ownerMonthlyCosts?: number }} input
 */
export function compareRentVsBuy({
  propertyPrice,
  down,
  purchaseCosts = 0,
  schedule = [],
  costRows = [],
  rent,
  rentAdjustAnnual = 0,
  appreciationAnnual = 0,
  investReturnAnnual = 0,
  horizonMonths,
  ownerMonthlyCosts = 0
}) {
  if (!Number.isFinite(propertyPrice) || propertyPrice <= 0) return { error: 'Informe o valor do imóvel.' }
  if (!Number.isFinite(down) || down < 0 || down > propertyPrice) return { error: 'A entrada deve estar entre zero e o valor do imóvel.' }
  if (!Number.isFinite(rent) || rent < 0) return { error: 'Informe o aluguel.' }
  if (!Number.isInteger(horizonMonths) || horizonMonths < 1 || horizonMonths > MAX_MONTHS) {
    return { error: `O horizonte deve ter entre 1 e ${MAX_MONTHS} meses.` }
  }
  if (![purchaseCosts, ownerMonthlyCosts].every(value => Number.isFinite(value) && value >= 0)) {
    return { error: 'Os custos devem ser valores não negativos.' }
  }
  if (!Number.isFinite(rentAdjustAnnual) || rentAdjustAnnual <= -1) return { error: 'Reajuste do aluguel inválido.' }
  if (!Number.isFinite(appreciationAnnual) || appreciationAnnual <= -1) return { error: 'Valorização do imóvel inválida.' }
  const investMonthly = annualToMonthly(investReturnAnnual)
  if (!Number.isFinite(investMonthly)) return { error: 'Rendimento dos investimentos inválido.' }
  if (down < propertyPrice && !schedule.length) return { error: 'Falta a tabela do financiamento.' }

  const appreciationMonthly = Math.expm1(Math.log1p(appreciationAnnual) / 12)
  let renterPortfolio = down + purchaseCosts
  let buyerPortfolio = 0
  let propertyValue = propertyPrice
  let balance = propertyPrice - down
  let monthlyRent = rent
  let totalRent = 0
  let totalBuyerOutflow = down + purchaseCosts
  let buyLeadMonth = null
  const months = []

  for (let month = 1; month <= horizonMonths; month++) {
    if (month > 1 && (month - 1) % 12 === 0) monthlyRent *= 1 + rentAdjustAnnual
    const row = schedule[month - 1]
    const costs = costRows[month - 1] || {}
    const installment = row
      ? row.payment + (row.balloon || 0) + (costs.mip || 0) + (costs.dfi || 0) + (costs.admin || 0)
      : 0
    if (row) balance = row.balance
    const buyerOutflow = installment + ownerMonthlyCosts

    renterPortfolio *= 1 + investMonthly
    buyerPortfolio *= 1 + investMonthly
    const difference = buyerOutflow - monthlyRent
    if (difference > 0) renterPortfolio += difference
    else buyerPortfolio -= difference

    propertyValue *= 1 + appreciationMonthly
    totalRent += monthlyRent
    totalBuyerOutflow += buyerOutflow

    const buyerWealth = propertyValue - balance + buyerPortfolio
    if (buyLeadMonth === null && buyerWealth >= renterPortfolio) buyLeadMonth = month
    months.push({
      month,
      rent: round2(monthlyRent),
      buyerOutflow: round2(buyerOutflow),
      propertyValue: round2(propertyValue),
      balance: round2(balance),
      buyerWealth: round2(buyerWealth),
      renterWealth: round2(renterPortfolio)
    })
  }

  const last = months.at(-1)
  return {
    buyerWealth: last.buyerWealth,
    renterWealth: last.renterWealth,
    difference: round2(last.buyerWealth - last.renterWealth),
    winner: Math.abs(last.buyerWealth - last.renterWealth) < 0.005 ? 'tie' : last.buyerWealth > last.renterWealth ? 'buy' : 'rent',
    buyLeadMonth,
    propertyValue: last.propertyValue,
    balance: last.balance,
    totalRent: round2(totalRent),
    totalBuyerOutflow: round2(totalBuyerOutflow),
    months
  }
}
