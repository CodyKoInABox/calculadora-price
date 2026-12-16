/**
 * Exemplos numéricos das páginas de conteúdo, calculados pelo próprio motor da
 * calculadora (nada de número digitado à mão). examples.test.js confere os
 * resultados com as fórmulas fechadas de Price e SAC.
 */
import { curvePresets, extrasToMap, simulateFinancing, solveFromMaxPayment } from '../engine/math'
import { findRateFromPayment } from '../engine/rateFinder'
import { compareRefinance } from '../engine/refinance'
import { simulatePrepayment } from '../engine/prepayment'
import { calculateCollection } from '../engine/collection'
import { compareRentVsBuy } from '../engine/rentVsBuy'
import { compareAmortizeInvestWealth } from '../engine/invest'

/** Mesmo financiamento que a calculadora abre por padrão (src/defaults.js). */
export const BASE = { property: 300000, down: 60000, months: 36, rate: 0.01 }

const simulate = (mode, extra = {}) => {
  const result = simulateFinancing({ ...BASE, mode, balloons: new Map(), curveControls: [...curvePresets.linear], ...extra })
  if (result.error) throw new Error(result.error)
  return result
}

const summary = result => {
  const rows = result.schedule
  return {
    principal: result.principal,
    first: rows[0].payment,
    last: rows[rows.length - 1].payment,
    max: Math.max(...rows.map(row => row.payment)),
    min: Math.min(...rows.map(row => row.payment)),
    firstInterest: rows[0].interest,
    firstAmortization: rows[0].amortization,
    totalInterest: result.totalInterest,
    totalPaid: Math.round((result.totalRegular + result.totalBalloon) * 100) / 100,
    totalBalloon: result.totalBalloon,
    effectiveMonths: result.effectiveMonths,
    paymentAt: month => rows[month - 1]?.payment ?? 0
  }
}

export function buildExamples() {
  const priceResult = simulate('price')
  const price = summary(priceResult)
  const sac = summary(simulate('sac'))
  const curve = summary(simulate('growing'))

  const balloonRows = [{ recurrence: 'every', month: 12, everyN: 12, amount: 20000 }]
  const balloons = summary(simulate('price', { balloons: extrasToMap(true, balloonRows, BASE.months) }))

  const extraRows = [{ recurrence: 'every', month: 12, everyN: 12, amount: 10000 }]
  const amortizeResult = simulate('price', { balloons: extrasToMap(true, extraRows, BASE.months), extraEffect: 'term' })
  const amortize = summary(amortizeResult)
  const wealth = compareAmortizeInvestWealth({ result: amortizeResult, baseResult: priceResult, annualRate: 0.1, taxed: true })

  const maxPayment = 8000
  const inverse = solveFromMaxPayment({ targetPayment: maxPayment, ...BASE, mode: 'price', balloons: new Map(), curveControls: [...curvePresets.linear] })

  const rateOffer = { cashPrice: 1000, payment: 99.9, installments: 12 }
  const rate = findRateFromPayment(rateOffer)

  const refinanceInput = { balance: 200000, currentRate: 0.01, currentMonths: 120, newRate: 0.008, newMonths: 120, upfrontCosts: 3000 }
  const refinance = compareRefinance(refinanceInput)

  const contract = { principal: priceResult.principal, rate: BASE.rate, months: BASE.months, system: 'price', firstDueIso: '2026-02-10' }
  const prepayInput = { ...contract, dateIso: '2027-01-10', mode: 'parcelas', marked: [31, 32, 33, 34, 35, 36], proRata: 'parcelas' }
  const prepayment = simulatePrepayment(prepayInput)

  const collectionInput = {
    ...contract,
    calcDateIso: '2026-06-10',
    overdue: [
      { month: 1, paid: true }, { month: 2, paid: true }, { month: 3, paid: false },
      { month: 4, paid: false }, { month: 5, paid: false }
    ],
    finePct: 2,
    moraMonthlyPct: 1,
    proRata: 'parcelas'
  }
  const collection = calculateCollection(collectionInput)

  const rentInput = { propertyPrice: BASE.property, down: BASE.down, purchaseCosts: 12000, schedule: priceResult.schedule, rent: 1500, rentAdjustAnnual: 0.05, appreciationAnnual: 0.05, investReturnAnnual: 0.1, horizonMonths: 36 }
  const rentVsBuy = compareRentVsBuy(rentInput)

  return { base: BASE, price, sac, curve, balloons, balloonRows, amortize, extraRows, wealth, maxPayment, inverse, rateOffer, rate, refinanceInput, refinance, prepayInput, prepayment, collectionInput, collection, rentInput, rentVsBuy }
}
