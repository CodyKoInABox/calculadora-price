import { monthlyIrr } from './costs'

const MAX_INSTALLMENTS = 600
const round2 = value => Math.round(value * 100) / 100
const toAnnual = monthly => (Number.isFinite(monthly) ? Math.expm1(12 * Math.log1p(monthly)) : Number.NaN)

/**
 * Descobre a taxa de juros embutida numa oferta "N x R$ X" para um preço à vista.
 *
 * Fluxo do comprador: recebe o bem (preço à vista − entrada) e paga N parcelas iguais.
 * A taxa mensal é a TIR desse fluxo: (preço − entrada) = Σ X/(1+i)^t, t = 1..N.
 * Com firstAtStart (1 + N−1, primeira parcela no ato), a primeira parcela sai em t = 0:
 * (preço − entrada − X) = Σ X/(1+i)^t, t = 1..N−1.
 * O CET desconta também as tarifas pagas à parte no ato (upfrontFees), que reduzem o valor
 * efetivamente recebido. A taxa anual é efetiva: (1+i)^12 − 1.
 *
 * @param {{ cashPrice: number, payment: number, installments: number, downPayment?: number, firstAtStart?: boolean, upfrontFees?: number }} input
 */
export function findRateFromPayment({
  cashPrice,
  payment,
  installments,
  downPayment = 0,
  firstAtStart = false,
  upfrontFees = 0
}) {
  if (!Number.isFinite(cashPrice) || cashPrice <= 0) return { error: 'Informe o preço à vista.' }
  if (!Number.isFinite(payment) || payment <= 0) return { error: 'Informe o valor da parcela.' }
  if (!Number.isInteger(installments) || installments < 1 || installments > MAX_INSTALLMENTS) {
    return { error: `O número de parcelas deve ser inteiro entre 1 e ${MAX_INSTALLMENTS}.` }
  }
  if (!Number.isFinite(downPayment) || downPayment < 0 || downPayment >= cashPrice) {
    return { error: 'A entrada deve ser menor que o preço à vista.' }
  }
  if (!Number.isFinite(upfrontFees) || upfrontFees < 0) return { error: 'As tarifas devem ser um valor não negativo.' }

  const financed = cashPrice - downPayment
  const totalInstallments = payment * installments
  const totalInterest = totalInstallments - financed
  // Centavo de tolerância: "10 x 100,00" por 1.000,00 é sem juros.
  if (totalInterest < -0.005) {
    return { error: 'As parcelas somam menos que o preço à vista: não há juros nessa oferta (é desconto).' }
  }

  if (upfrontFees >= financed) return { error: 'As tarifas não podem passar do valor financiado.' }

  const solve = net => {
    const flows = new Array(firstAtStart ? installments - 1 : installments).fill(payment)
    const start = firstAtStart ? net - payment : net
    if (flows.length === 0) return Math.abs(start) < 0.005 ? 0 : Number.NaN
    if (Math.abs(flows.length * payment - start) < 0.005) return 0
    return monthlyIrr(start, flows)
  }

  const zeroInterest = Math.abs(totalInterest) < 0.005
  const monthlyRate = zeroInterest ? 0 : solve(financed)
  if (!Number.isFinite(monthlyRate)) {
    return { error: 'Não foi possível encontrar a taxa: ela passaria de 100% ao mês.' }
  }
  const cetMonthly = upfrontFees > 0 ? solve(financed - upfrontFees) : monthlyRate

  return {
    financed: round2(financed),
    monthlyRate: Math.max(0, monthlyRate),
    annualRate: Math.max(0, toAnnual(monthlyRate)),
    cetMonthly,
    cetAnnual: toAnnual(cetMonthly),
    totalPaid: round2(downPayment + totalInstallments + upfrontFees),
    totalInterest: round2(Math.max(0, totalInterest)),
    markup: (downPayment + totalInstallments + upfrontFees) / cashPrice - 1,
    zeroInterest
  }
}
