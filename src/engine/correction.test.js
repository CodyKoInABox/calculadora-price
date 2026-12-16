import { describe, expect, it } from 'vitest'
import { curvePresets, pricePayment, simulateFinancing, solveFromMaxPayment, maxRegularPayment } from './math'

const base = { property: 100000, down: 0, months: 120, rate: 0.008, balloons: new Map(), curveControls: [...curvePresets.linear] }
const run = input => simulateFinancing({ ...base, ...input })
const c = 0.004 // 0,4% a.m. (cerca de 4,9% a.a.)

describe('correção monetária na Price', () => {
  it('parcela_k = PMT·(1+c)^k e saldo_k = saldo real·(1+c)^k (até 2 centavos: correção e juros arredondados no mês)', () => {
    const r = run({ mode: 'price', correctionRate: c })
    expect(r.error).toBeUndefined()
    const pmt = pricePayment(100000, 0.008, 120)
    for (const row of r.schedule) {
      const k = row.month
      const factor = (1 + c) ** k
      expect(Math.abs(row.payment - pmt * factor)).toBeLessThanOrEqual(0.02)
      const realBalance = 100000 * 1.008 ** k - pmt * (1.008 ** k - 1) / 0.008
      expect(Math.abs(row.balance - realBalance * factor)).toBeLessThanOrEqual(0.006)
    }
    expect(r.schedule.at(-1).balance).toBe(0)
  })

  it('amortizado = financiado + correção, e juros sobre o saldo corrigido', () => {
    const r = run({ mode: 'price', correctionRate: c })
    const amortized = r.schedule.reduce((sum, row) => sum + row.amortization, 0)
    expect(amortized).toBeCloseTo(100000 + r.totalCorrection, 6)
    const first = r.schedule[0]
    expect(first.correction).toBeCloseTo(400, 6)
    expect(first.interest).toBeCloseTo(100400 * 0.008, 6)
  })

  it('juro zero: parcela = (PV/n)·(1+c)^k', () => {
    const r = run({ mode: 'price', rate: 0, correctionRate: c })
    for (const row of r.schedule) {
      expect(Math.abs(row.payment - (100000 / 120) * (1 + c) ** row.month)).toBeLessThanOrEqual(0.02)
    }
  })
})

describe('correção monetária no SAC', () => {
  it('amortização_k = (PV/n)·(1+c)^k e juros_k = PV·(1−(k−1)/n)·i·(1+c)^k', () => {
    const r = run({ mode: 'sac', correctionRate: c })
    expect(r.error).toBeUndefined()
    for (const row of r.schedule) {
      const k = row.month
      const factor = (1 + c) ** k
      expect(Math.abs(row.amortization - (100000 / 120) * factor)).toBeLessThanOrEqual(0.02)
      expect(Math.abs(row.interest - 100000 * (1 - (k - 1) / 120) * 0.008 * factor)).toBeLessThanOrEqual(0.006)
      expect(Math.abs(row.balance - 100000 * (1 - k / 120) * factor)).toBeLessThanOrEqual(0.006)
    }
    expect(r.schedule.at(-1).balance).toBe(0)
  })

  it('a primeira parcela já vem corrigida e a maior pode não ser a primeira', () => {
    const r = run({ mode: 'sac', correctionRate: 0.01 })
    // mês 1: amortização 833,33·1,01 + juros 101000·0,8%
    expect(r.schedule[0].payment).toBeCloseTo(841.67 + 808, 1)
    const values = r.schedule.map(row => row.payment)
    expect(Math.max(...values)).toBeGreaterThan(values[0])
  })
})

describe('correção monetária: regras gerais', () => {
  it('sem correção, Price e SAC ficam idênticos aos de antes', () => {
    for (const mode of ['price', 'sac']) {
      expect(run({ mode, correctionRate: 0 })).toEqual(run({ mode }))
    }
  })

  it('Curva recusa correção; correção negativa é recusada', () => {
    expect(run({ mode: 'growing', correctionRate: c }).error).toMatch(/Price, SAC e SACRE/)
    expect(run({ mode: 'price', correctionRate: -0.001 }).error).toBeDefined()
    expect(run({ mode: 'sac', correctionRate: Number.NaN }).error).toBeDefined()
  })

  it('balão com "reduzir parcela" recalcula a partir do saldo corrigido', () => {
    for (const mode of ['price', 'sac']) {
      const r = run({ mode, correctionRate: c, balloons: new Map([[24, 20000]]), extraEffect: 'payment' })
      expect(r.error).toBeUndefined()
      expect(r.schedule).toHaveLength(120)
      expect(r.schedule.at(-1).balance).toBe(0)
      const before = r.schedule[23].payment
      const after = r.schedule[24].payment
      expect(after).toBeLessThan(before)
    }
    const r = run({ mode: 'price', correctionRate: c, balloons: new Map([[24, 20000]]), extraEffect: 'payment' })
    const balance24 = r.schedule[23].balance
    const pmt = pricePayment(balance24, 0.008, 96)
    expect(Math.abs(r.schedule[24].payment - pmt * (1 + c))).toBeLessThanOrEqual(0.02)
  })

  it('balão com "reduzir prazo" mantém a parcela real e termina antes', () => {
    const pmt = pricePayment(100000, 0.008, 120)
    const r = run({ mode: 'price', correctionRate: c, balloons: new Map([[24, 20000]]), extraEffect: 'term' })
    expect(r.error).toBeUndefined()
    expect(r.schedule.length).toBeLessThan(120)
    expect(r.schedule.at(-1).balance).toBe(0)
    const row = r.schedule[30]
    expect(Math.abs(row.payment - pmt * (1 + c) ** row.month)).toBeLessThanOrEqual(0.02)
  })

  it('cálculo inverso respeita a parcela máxima com correção', () => {
    const solved = solveFromMaxPayment({ ...base, targetPayment: 2000, solveFor: 'principal', mode: 'price', correctionRate: c })
    expect(solved.error).toBeUndefined()
    expect(maxRegularPayment(solved.schedule)).toBeLessThanOrEqual(2000)
  })
})
