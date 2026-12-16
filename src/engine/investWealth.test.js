import { describe, expect, it } from 'vitest'
import { curvePresets, simulateFinancing } from './math'
import { compareAmortizeInvestWealth } from './invest'

const i = 0.01
const loanAnnual = (1 + i) ** 12 - 1
const run = (balloons, extraEffect = 'payment', mode = 'price') => simulateFinancing({
  property: 100000, down: 0, months: 120, rate: i, mode, balloons, extraEffect, curveControls: [...curvePresets.linear]
})

describe('compareAmortizeInvestWealth', () => {
  for (const extraEffect of ['payment', 'term']) {
    it(`sem IR e rendimento = taxa do contrato: empate (${extraEffect})`, () => {
      const r = compareAmortizeInvestWealth({
        result: run(new Map([[12, 10000], [36, 5000]]), extraEffect), baseResult: run(new Map()), annualRate: loanAnnual, taxed: false
      })
      expect(Math.abs(r.difference)).toBeLessThan(3)
      expect(r.breakEvenAnnual).toBeCloseTo(loanAnnual, 3)
      expect(r.contributed).toBe(15000)
    })
  }

  it('rendimento menor que a taxa: amortizar ganha; maior: investir ganha', () => {
    const result = run(new Map([[12, 10000]]))
    const baseResult = run(new Map())
    expect(compareAmortizeInvestWealth({ result, baseResult, annualRate: 0.06, taxed: false }).winner).toBe('amortize')
    expect(compareAmortizeInvestWealth({ result, baseResult, annualRate: 0.2, taxed: false }).winner).toBe('invest')
  })

  it('investindo sem rendimento, o patrimônio é o próprio extra; amortizando, extra + juros economizados', () => {
    const r = compareAmortizeInvestWealth({ result: run(new Map([[12, 10000]])), baseResult: run(new Map()), annualRate: 0, taxed: false })
    expect(r.investWealth).toBeCloseTo(10000, 6)
    expect(r.amortizeWealth).toBeCloseTo(10000 + r.interestSaved, 2)
  })

  it('IR sobre o ganho eleva a taxa de empate acima da taxa do contrato', () => {
    const r = compareAmortizeInvestWealth({ result: run(new Map([[12, 10000]])), baseResult: run(new Map()), annualRate: 0.1, taxed: true })
    expect(r.breakEvenAnnual).toBeGreaterThan(loanAnnual)
  })

  it('SAC e prazo reduzido também fecham', () => {
    const r = compareAmortizeInvestWealth({
      result: run(new Map([[24, 20000]]), 'term', 'sac'), baseResult: run(new Map(), 'term', 'sac'), annualRate: loanAnnual, taxed: false
    })
    expect(Math.abs(r.difference)).toBeLessThan(3)
  })

  it('sem extras ou com erro devolve null', () => {
    expect(compareAmortizeInvestWealth({ result: run(new Map()), baseResult: run(new Map()), annualRate: 0.1 })).toBeNull()
    expect(compareAmortizeInvestWealth({ result: { error: 'x' }, baseResult: run(new Map()), annualRate: 0.1 })).toBeNull()
  })
})
