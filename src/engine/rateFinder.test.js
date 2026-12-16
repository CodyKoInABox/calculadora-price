import { describe, expect, it } from 'vitest'
import { findRateFromPayment } from './rateFinder'
import { pricePayment } from './math'

// TIR independente por Newton, para conferir a bisseção do motor.
function newtonRate(pv, pmt, n, due = false) {
  let i = 0.01
  for (let k = 0; k < 100; k++) {
    const a = (1 - (1 + i) ** -n) / i
    const factor = due ? 1 + i : 1
    const f = pmt * a * factor - pv
    const h = 1e-7
    const a2 = (1 - (1 + i + h) ** -n) / (i + h)
    const f2 = pmt * a2 * (due ? 1 + i + h : 1) - pv
    i -= f / ((f2 - f) / h)
  }
  return i
}

describe('findRateFromPayment', () => {
  it('recupera a taxa de uma parcela Price exata (ida e volta)', () => {
    for (const [pv, rate, n] of [[10000, 0.02, 12], [250000, 0.009, 360], [3500, 0.0499, 24]]) {
      const pmt = pricePayment(pv, rate, n)
      const r = findRateFromPayment({ cashPrice: pv, payment: pmt, installments: n })
      expect(r.monthlyRate).toBeCloseTo(rate, 10)
      expect(r.annualRate).toBeCloseTo((1 + rate) ** 12 - 1, 9)
    }
  })

  it('12 x 1.000 por 10.000 à vista: 2,9229% a.m. (RATE da planilha)', () => {
    const r = findRateFromPayment({ cashPrice: 10000, payment: 1000, installments: 12 })
    expect(r.monthlyRate).toBeCloseTo(0.0292285, 6)
    expect(r.monthlyRate).toBeCloseTo(newtonRate(10000, 1000, 12), 10)
    expect(r.annualRate).toBeCloseTo(1.0292285 ** 12 - 1, 5)
    expect(r.totalPaid).toBe(12000)
    expect(r.totalInterest).toBe(2000)
    expect(r.markup).toBeCloseTo(0.2, 12)
    expect(r.cetMonthly).toBe(r.monthlyRate)
  })

  it('primeira parcela no ato (1 + 9) usa a fórmula de renda antecipada', () => {
    const r = findRateFromPayment({ cashPrice: 2000, payment: 230, installments: 10, firstAtStart: true })
    expect(r.monthlyRate).toBeCloseTo(newtonRate(2000, 230, 10, true), 10)
    // Ida e volta: PMT antecipada = PV·i / ((1 − (1+i)^−n)(1+i))
    const i = r.monthlyRate
    expect(2000 * i / ((1 - (1 + i) ** -10) * (1 + i))).toBeCloseTo(230, 8)
  })

  it('entrada reduz o valor financiado', () => {
    const pmt = pricePayment(8000, 0.015, 18)
    const r = findRateFromPayment({ cashPrice: 10000, downPayment: 2000, payment: pmt, installments: 18 })
    expect(r.financed).toBe(8000)
    expect(r.monthlyRate).toBeCloseTo(0.015, 10)
    expect(r.totalPaid).toBeCloseTo(2000 + 18 * pmt, 2)
  })

  it('tarifas pagas no ato aumentam o CET, não a taxa', () => {
    const pmt = pricePayment(10000, 0.02, 12)
    const r = findRateFromPayment({ cashPrice: 10000, payment: pmt, installments: 12, upfrontFees: 300 })
    expect(r.monthlyRate).toBeCloseTo(0.02, 10)
    expect(r.cetMonthly).toBeCloseTo(newtonRate(9700, pmt, 12), 10)
    expect(r.cetMonthly).toBeGreaterThan(0.02)
    expect(r.cetAnnual).toBeCloseTo((1 + r.cetMonthly) ** 12 - 1, 12)
  })

  it('sem juros: 10 x 100 por 1.000 dá taxa zero', () => {
    const r = findRateFromPayment({ cashPrice: 1000, payment: 100, installments: 10 })
    expect(r.zeroInterest).toBe(true)
    expect(r.monthlyRate).toBe(0)
    expect(r.annualRate).toBe(0)
    expect(r.totalInterest).toBe(0)
  })

  it('parcela única no ato igual ao preço é taxa zero', () => {
    const r = findRateFromPayment({ cashPrice: 500, payment: 500, installments: 1, firstAtStart: true })
    expect(r.monthlyRate).toBe(0)
  })

  it('recusa entradas inválidas e ofertas com desconto', () => {
    expect(findRateFromPayment({ cashPrice: 0, payment: 10, installments: 2 }).error).toBeTruthy()
    expect(findRateFromPayment({ cashPrice: 100, payment: 0, installments: 2 }).error).toBeTruthy()
    expect(findRateFromPayment({ cashPrice: 100, payment: 10, installments: 0 }).error).toBeTruthy()
    expect(findRateFromPayment({ cashPrice: 100, payment: 10, installments: 2.5 }).error).toBeTruthy()
    expect(findRateFromPayment({ cashPrice: 100, payment: 10, installments: 601 }).error).toBeTruthy()
    expect(findRateFromPayment({ cashPrice: 100, downPayment: 100, payment: 10, installments: 2 }).error).toBeTruthy()
    expect(findRateFromPayment({ cashPrice: 1000, payment: 90, installments: 10 }).error).toMatch(/desconto/)
    expect(findRateFromPayment({ cashPrice: 1000, payment: 3000, installments: 2 }).error).toMatch(/100%/)
  })
})
