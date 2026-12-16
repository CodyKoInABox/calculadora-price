import { curvePresets, simulateFinancing } from './math'
import { monthlyIrr } from './costs'

const round2 = value => Math.round(value * 100) / 100

/**
 * Portabilidade ou refinanciamento: o saldo devedor atual vai para uma nova taxa e um novo prazo.
 *
 * Premissas:
 * - O contrato atual continua do jeito que está: saldo, taxa e prazo restante, sem balões.
 * - O novo contrato começa no mesmo mês, sobre saldo + custos financiados.
 * - Custos pagos à vista (avaliação, registro, tarifas) saem no mês 0.
 * - Economia nominal = total que ainda pagaria no atual − (total do novo + custos à vista).
 *   Prazo maior pode baixar a parcela e mesmo assim custar mais; por isso também há o valor
 *   presente da economia, descontado a uma taxa mensal escolhida (0 = nominal).
 * - O mês de retorno é o primeiro em que a economia acumulada nas parcelas cobre os custos à vista.
 * - O CET do novo contrato considera que o cliente "recebe" o saldo quitado e paga os custos à vista.
 *
 * @param {{ balance: number, currentRate: number, currentMonths: number, currentMode?: 'price'|'sac', newRate: number, newMonths: number, newMode?: 'price'|'sac', upfrontCosts?: number, financedCosts?: number, correctionRate?: number, discountRate?: number }} input
 */
export function compareRefinance({
  balance,
  currentRate,
  currentMonths,
  currentMode = 'price',
  newRate,
  newMonths,
  newMode = 'price',
  upfrontCosts = 0,
  financedCosts = 0,
  correctionRate = 0,
  discountRate = 0
}) {
  if (!Number.isFinite(balance) || balance <= 0) return { error: 'Informe o saldo devedor atual.' }
  if (![upfrontCosts, financedCosts].every(value => Number.isFinite(value) && value >= 0)) {
    return { error: 'Os custos devem ser valores não negativos.' }
  }
  if (!Number.isFinite(discountRate) || discountRate < 0) return { error: 'A taxa de desconto deve ser não negativa.' }

  const shared = { down: 0, balloons: new Map(), curveControls: [...curvePresets.linear], correctionRate }
  const current = simulateFinancing({ ...shared, property: balance, months: currentMonths, rate: currentRate, mode: currentMode })
  if (current.error) return { error: `Contrato atual: ${current.error}` }
  const next = simulateFinancing({ ...shared, property: balance + financedCosts, months: newMonths, rate: newRate, mode: newMode })
  if (next.error) return { error: `Novo contrato: ${next.error}` }

  const horizon = Math.max(current.schedule.length, next.schedule.length)
  let cumulative = 0
  let breakEvenMonth = upfrontCosts === 0 ? 0 : null
  let presentValue = -upfrontCosts
  let factor = 1
  const monthly = []
  for (let index = 0; index < horizon; index++) {
    const oldPayment = current.schedule[index]?.payment ?? 0
    const newPayment = next.schedule[index]?.payment ?? 0
    const difference = oldPayment - newPayment
    cumulative += difference
    factor /= 1 + discountRate
    presentValue += difference * factor
    if (breakEvenMonth === null && cumulative >= upfrontCosts - 0.005) breakEvenMonth = index + 1
    monthly.push({ month: index + 1, oldPayment, newPayment, cumulativeSavings: round2(cumulative - upfrontCosts) })
  }

  const currentTotal = current.totalRegular
  const newTotal = round2(next.totalRegular + upfrontCosts)
  const cetMonthly = monthlyIrr(balance - upfrontCosts, next.schedule.map(row => row.payment))

  return {
    current,
    next,
    currentFirst: current.schedule[0].payment,
    newFirst: next.schedule[0].payment,
    currentTotal,
    newTotal,
    savings: round2(currentTotal - newTotal),
    presentValueSavings: round2(presentValue),
    discountRate,
    breakEvenMonth,
    longerTerm: newMonths > currentMonths,
    cetMonthly,
    cetAnnual: Number.isFinite(cetMonthly) ? Math.expm1(12 * Math.log1p(cetMonthly)) : Number.NaN,
    monthly
  }
}
