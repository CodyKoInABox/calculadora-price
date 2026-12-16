import { describe, expect, it } from 'vitest'
import { compareRefinance } from './refinance'
import { pricePayment } from './math'

const annuity = (i, n) => (1 - (1 + i) ** -n) / i
const base = { balance: 200000, currentRate: 0.011, currentMonths: 240, newRate: 0.009, newMonths: 240 }

describe('compareRefinance', () => {
  it('mesma taxa e prazo, sem custos: economia zero', () => {
    const r = compareRefinance({ ...base, newRate: 0.011 })
    expect(r.savings).toBe(0)
    expect(r.presentValueSavings).toBe(0)
    expect(r.breakEvenMonth).toBe(0)
  })

  it('taxa menor no mesmo prazo: economia = n·(PMT1 − PMT2)', () => {
    const r = compareRefinance(base)
    const pmt1 = pricePayment(200000, 0.011, 240)
    const pmt2 = pricePayment(200000, 0.009, 240)
    expect(r.currentFirst).toBeCloseTo(pmt1, 1)
    expect(r.newFirst).toBeCloseTo(pmt2, 1)
    expect(Math.abs(r.savings - 240 * (pmt1 - pmt2))).toBeLessThan(1)
    expect(r.longerTerm).toBe(false)
    expect(r.cetMonthly).toBeCloseTo(0.009, 6)
  })

  it('custos à vista: mês de retorno = ⌈custo / diferença da parcela⌉', () => {
    const r = compareRefinance({ ...base, upfrontCosts: 5000 })
    const diff = pricePayment(200000, 0.011, 240) - pricePayment(200000, 0.009, 240)
    expect(r.breakEvenMonth).toBe(Math.ceil(5000 / diff))
    expect(r.newTotal).toBeCloseTo(r.next.totalRegular + 5000, 2)
    expect(r.cetMonthly).toBeGreaterThan(0.009)
  })

  it('custos financiados entram no novo saldo', () => {
    const r = compareRefinance({ ...base, financedCosts: 4000 })
    expect(r.newFirst).toBeCloseTo(pricePayment(204000, 0.009, 240), 1)
    // O cliente "recebe" 200 mil e paga parcelas sobre 204 mil: CET acima da taxa
    expect(r.cetMonthly).toBeGreaterThan(0.009)
  })

  it('valor presente à taxa atual: saldo − PMT2·a(n, i1)', () => {
    const r = compareRefinance({ ...base, discountRate: 0.011 })
    const pmt2 = pricePayment(200000, 0.009, 240)
    expect(Math.abs(r.presentValueSavings - (200000 - pmt2 * annuity(0.011, 240)))).toBeLessThan(0.5)
  })

  it('prazo maior: parcela menor, mas pode pagar mais no total', () => {
    const r = compareRefinance({ ...base, newRate: 0.0105, newMonths: 360 })
    expect(r.newFirst).toBeLessThan(r.currentFirst)
    expect(r.savings).toBeLessThan(0)
    expect(r.longerTerm).toBe(true)
    expect(r.monthly).toHaveLength(360)
    expect(r.monthly[300].oldPayment).toBe(0)
  })

  it('SAC para Price e economia acumulada mês a mês', () => {
    const r = compareRefinance({ ...base, currentMode: 'sac', newMode: 'price', upfrontCosts: 1000 })
    expect(r.currentFirst).toBeCloseTo(200000 / 240 + 2200, 1)
    const last = r.monthly.at(-1)
    expect(last.cumulativeSavings).toBeCloseTo(r.savings, 1)
  })

  it('erros de entrada', () => {
    expect(compareRefinance({ ...base, balance: 0 }).error).toBeTruthy()
    expect(compareRefinance({ ...base, upfrontCosts: -1 }).error).toBeTruthy()
    expect(compareRefinance({ ...base, discountRate: -0.1 }).error).toBeTruthy()
    expect(compareRefinance({ ...base, newMonths: 0 }).error).toMatch(/Novo contrato/)
    expect(compareRefinance({ ...base, currentMonths: 0 }).error).toMatch(/Contrato atual/)
  })
})
