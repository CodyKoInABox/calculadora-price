import { annualToMonthly } from './math'

export const IR_BRACKETS = [
  { maxDays: 180, rate: 0.225 },
  { maxDays: 360, rate: 0.2 },
  { maxDays: 720, rate: 0.175 },
  { maxDays: Infinity, rate: 0.15 }
]

export function irRateForDays(days) {
  return IR_BRACKETS.find(bracket => days <= bracket.maxDays).rate
}

/**
 * Rendimento de cada aporte (extra pago no mês m) até o fim do contrato.
 * O aporte começa a render no mês seguinte ao pagamento.
 *
 * @param {{ contributions: Map<number, number>, months: number, annualRate: number, taxed?: boolean }} input
 */
export function investedGain({ contributions, months, annualRate, taxed = true }) {
  const monthly = annualToMonthly(annualRate)
  let contributed = 0
  let gross = 0
  let ir = 0

  for (const [month, amount] of contributions) {
    const heldMonths = months - month
    const gain = amount * ((1 + monthly) ** heldMonths - 1)
    contributed += amount
    gross += gain
    ir += taxed ? gain * irRateForDays(heldMonths * 30) : 0
  }

  return {
    contributed,
    gross,
    ir,
    net: gross - ir
  }
}

/**
 * Menor taxa anual bruta cujo rendimento líquido iguala os juros economizados.
 * Retorna NaN se nenhuma taxa até 100% a.a. for suficiente.
 */
export function breakEvenAnnualRate({ contributions, months, interestSaved, taxed = true }) {
  if (!(interestSaved > 0)) return 0
  const netAt = annualRate => investedGain({ contributions, months, annualRate, taxed }).net
  if (netAt(1) < interestSaved) return Number.NaN

  let low = 0
  let high = 1
  for (let i = 0; i < 100; i++) {
    const middle = (low + high) / 2
    if (netAt(middle) < interestSaved) low = middle
    else high = middle
  }
  return (low + high) / 2
}

/**
 * Compara amortizar (juros economizados) com investir os mesmos extras.
 * baseResult é o mesmo cenário sem extras.
 */
export function compareAmortizeInvest({ result, baseResult, contributions, months, annualRate, taxed = true }) {
  if (!result || result.error || !baseResult || baseResult.error) return null
  const interestSaved = baseResult.totalInterest - result.totalInterest
  const invested = investedGain({ contributions, months, annualRate, taxed })
  return {
    interestSaved,
    invested,
    annualRate,
    taxed,
    breakEvenAnnual: breakEvenAnnualRate({ contributions, months, interestSaved, taxed })
  }
}

function netFutureValue(amount, heldMonths, monthly, taxed) {
  const gain = amount * ((1 + monthly) ** heldMonths - 1)
  const ir = taxed && gain > 0 ? gain * irRateForDays(heldMonths * 30) : 0
  return amount + gain - ir
}

/**
 * Amortizar ou investir, comparando patrimônio no fim do contrato com os mesmos fluxos de caixa.
 *
 * - Investir: cada extra pago no mês m vai para a aplicação e rende até o mês N.
 * - Amortizar: o extra vai para o financiamento; a diferença entre a parcela sem extras e a parcela
 *   com extras (todo mês, inclusive depois de quitar quando o prazo cai) vai para a aplicação.
 * Nos dois casos a dívida está quitada no mês N, então o patrimônio final é comparável.
 * Sem IR e com rendimento igual à taxa do financiamento, os dois empatam (valor presente das
 * parcelas economizadas = extras pagos). IR regressivo sobre o ganho de cada aporte.
 *
 * @param {{ result: object, baseResult: object, annualRate: number, taxed?: boolean }} input
 * result é o cenário com extras; baseResult, o mesmo sem extras.
 */
export function compareAmortizeInvestWealth({ result, baseResult, annualRate, taxed = true }) {
  if (!result || result.error || !baseResult || baseResult.error) return null
  const months = baseResult.schedule.length
  const extras = result.schedule.filter(row => row.balloon > 0).map(row => [row.month, row.balloon])
  if (!extras.length) return null

  const wealthAt = rate => {
    const monthly = annualToMonthly(rate)
    let invest = 0
    for (const [month, amount] of extras) invest += netFutureValue(amount, months - month, monthly, taxed)
    let amortize = 0
    for (let index = 0; index < months; index++) {
      const saving = (baseResult.schedule[index]?.payment ?? 0) - (result.schedule[index]?.payment ?? 0)
      if (saving !== 0) amortize += netFutureValue(saving, months - index - 1, monthly, taxed)
    }
    return { invest, amortize }
  }

  const at = wealthAt(annualRate)
  let breakEvenAnnual = 0
  const diff = rate => {
    const w = wealthAt(rate)
    return w.invest - w.amortize
  }
  if (diff(0) >= 0) breakEvenAnnual = 0
  else if (diff(1) < 0) breakEvenAnnual = Number.NaN
  else {
    let low = 0
    let high = 1
    for (let i = 0; i < 100; i++) {
      const middle = (low + high) / 2
      if (diff(middle) < 0) low = middle
      else high = middle
    }
    breakEvenAnnual = (low + high) / 2
  }

  return {
    contributed: extras.reduce((sum, [, amount]) => sum + amount, 0),
    interestSaved: baseResult.totalInterest - result.totalInterest,
    investWealth: at.invest,
    amortizeWealth: at.amortize,
    difference: at.amortize - at.invest,
    winner: at.amortize >= at.invest ? 'amortize' : 'invest',
    breakEvenAnnual,
    annualRate,
    taxed
  }
}

export const DEFAULT_INVEST_INPUTS = {
  rate: '10',
  taxed: true
}

/** Converte o campo de rendimento (% a.a., bruto) para decimal. */
export function parseInvestRate(raw) {
  const parsed = Number(String(raw ?? '').trim().replace(',', '.'))
  return Number.isFinite(parsed) && parsed >= 0 ? parsed / 100 : 0
}
