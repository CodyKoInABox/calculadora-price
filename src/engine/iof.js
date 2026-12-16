/**
 * IOF sobre operações de crédito de pessoa física (Decreto 6.306/2007, art. 7º, com as
 * alíquotas vigentes em 2026): 0,0082% ao dia sobre cada parcela de principal, contando os
 * dias da liberação até o vencimento e limitado a 365 dias, mais 0,38% fixos sobre o valor
 * liberado. As alíquotas são editáveis porque mudam por decreto (PJ usa 0,0041% ao dia).
 * Financiamento habitacional do SFH é isento: a UI deixa o IOF desligado por padrão.
 *
 * Premissas:
 * - Mês de 30 dias: a parcela do mês m vence no dia 30·m.
 * - A base diária é a amortização de cada mês (incluindo balões). Com correção monetária a
 *   amortização soma mais que o principal; ela é reescalada para somar o principal, porque o
 *   IOF incide sobre o valor liberado, não sobre a correção.
 */
export const DEFAULT_IOF_RATES = {
  dailyRate: 0.000082,
  fixedRate: 0.0038,
  maxDays: 365
}

const round2 = value => Math.round(value * 100) / 100

function validRates(rates) {
  const { dailyRate, fixedRate, maxDays } = { ...DEFAULT_IOF_RATES, ...rates }
  if (![dailyRate, fixedRate, maxDays].every(value => Number.isFinite(value) && value >= 0)) return null
  return { dailyRate, fixedRate, maxDays }
}

/**
 * @param {{ principal: number, schedule: Array<{ month?: number, amortization: number }>, rates?: Partial<typeof DEFAULT_IOF_RATES>, daysPerMonth?: number }} input
 */
export function computeIof({ principal, schedule, rates = DEFAULT_IOF_RATES, daysPerMonth = 30 }) {
  const valid = validRates(rates)
  if (!valid) return { error: 'As alíquotas de IOF devem ser números não negativos.' }
  if (!Number.isFinite(principal) || principal <= 0 || !schedule?.length) {
    return { error: 'Informe um valor financiado e uma tabela para calcular o IOF.' }
  }

  const amortized = schedule.reduce((sum, row) => sum + Math.max(0, row.amortization), 0)
  const scale = amortized > principal ? principal / amortized : 1

  let daily = 0
  schedule.forEach((row, index) => {
    const month = row.month ?? index + 1
    const days = Math.min(month * daysPerMonth, valid.maxDays)
    daily += Math.max(0, row.amortization) * scale * valid.dailyRate * days
  })
  const fixed = principal * valid.fixedRate

  return {
    fixed: round2(fixed),
    daily: round2(daily),
    total: round2(fixed) + round2(daily),
    effectiveRate: (round2(fixed) + round2(daily)) / principal
  }
}

/**
 * Valor a financiar quando IOF e tarifas entram no financiamento.
 * O IOF incide sobre o próprio valor financiado, então o bruto P resolve
 * P = líquido + tarifas + IOF(P). Como IOF(P)/P é quase constante (cerca de 3% no máximo),
 * a iteração de ponto fixo converge em poucas voltas; para quando muda menos de 1 centavo.
 *
 * @param {{ net: number, financedFees?: number, financeIof?: boolean, iofFor: (principal: number) => number }} input
 * iofFor recebe o principal bruto e devolve o IOF total (por exemplo, simulando a tabela e chamando computeIof).
 */
export function grossUpFinanced({ net, financedFees = 0, financeIof = true, iofFor }) {
  if (!Number.isFinite(net) || net <= 0) return { error: 'Informe um valor líquido maior que zero.' }
  if (!Number.isFinite(financedFees) || financedFees < 0) return { error: 'As tarifas devem ser um valor não negativo.' }
  const base = net + financedFees
  if (!financeIof) return { principal: round2(base), iof: round2(iofFor(round2(base))), withheld: round2(financedFees) }

  let principal = base
  let iof = 0
  for (let i = 0; i < 20; i++) {
    iof = iofFor(round2(principal))
    if (!Number.isFinite(iof)) return { error: 'Não foi possível calcular o IOF.' }
    const next = base + iof
    if (Math.abs(next - principal) < 0.005) {
      principal = next
      break
    }
    principal = next
  }
  principal = round2(principal)
  return { principal, iof: round2(iofFor(principal)), withheld: round2(principal - net) }
}
