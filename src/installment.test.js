import { describe, expect, it } from 'vitest'
import { curvePresets, simulateFinancing } from './engine/math'
import { computeCost } from './engine/costs'
import { incomeCommitmentFor, installmentAt, totalOutlay } from './installment'

const base = { property: 300000, down: 60000, months: 360, rate: 0.01, mode: 'price', balloons: new Map(), extraEffect: 'payment', curveControls: [...curvePresets.linear] }

function withCost(costs) {
  const out = simulateFinancing(base)
  return { ...out, cost: computeCost({ principal: out.principal, property: out.property, schedule: out.schedule, costs }) }
}

describe('installmentAt', () => {
  it('equals the Price PMT when there are no charges', () => {
    const r = withCost({ upfront: 0, monthlyAdmin: 0, mipMonthly: 0, dfiAnnual: 0 })
    const pmt = 240000 * 0.01 / (1 - 1.01 ** -360)
    const first = installmentAt(r, 0)
    expect(first.charges).toBe(0)
    expect(first.total).toBeCloseTo(pmt, 2)
    expect(first.total).toBe(first.base)
  })

  it('adds MIP on the opening balance, DFI on the property and the admin fee', () => {
    const r = withCost({ upfront: 0, monthlyAdmin: 25, mipMonthly: 0.03, dfiAnnual: 0.12 })
    const first = installmentAt(r, 0)
    expect(first.mip).toBe(72) // 240.000 × 0,03%
    expect(first.dfi).toBe(30) // 300.000 × 0,12% / 12
    expect(first.admin).toBe(25)
    expect(first.charges).toBe(127)
    expect(first.total).toBeCloseTo(first.base + 127, 2)
    // MIP cai com o saldo, então a última parcela total é menor que a primeira
    const last = installmentAt(r, 359)
    expect(last.mip).toBeLessThan(first.mip)
    expect(last.total).toBeLessThan(first.total)
  })

  it('returns null outside the schedule', () => {
    expect(installmentAt(withCost({}), 999)).toBeNull()
  })
})

describe('totalOutlay', () => {
  it('includes down payment, installments, extras and all charges', () => {
    const r = withCost({ upfront: 1500, monthlyAdmin: 25, mipMonthly: 0.03, dfiAnnual: 0.12 })
    const expected = r.down + r.totalRegular + r.totalBalloon + r.cost.totalCost
    expect(totalOutlay(r)).toBeCloseTo(expected, 2)
    expect(r.cost.totalCost).toBeGreaterThan(1500 + 25 * 360)
  })
})

describe('incomeCommitmentFor', () => {
  const costs = { upfront: 0, monthlyAdmin: 25, mipMonthly: 0.03, dfiAnnual: 0.12 }

  it('usa a mesma parcela total do resumo, com seguros e taxa', () => {
    const r = withCost(costs)
    const data = incomeCommitmentFor(r, 10000)
    expect(data.first).toBe(installmentAt(r, 0).total)
    // PMT 2.468,63 + MIP 72 + DFI 30 + taxa 25
    expect(data.first).toBeCloseTo(240000 * 0.01 / (1 - 1.01 ** -360) + 127, 1)
    const totals = r.schedule.map((_, k) => installmentAt(r, k).total)
    expect(data.highest).toBe(Math.max(...totals))
  })

  it('SAC com seguros: a maior é a primeira, igual à do resumo', () => {
    const out = simulateFinancing({ ...base, mode: 'sac' })
    const r = { ...out, cost: computeCost({ principal: out.principal, property: out.property, schedule: out.schedule, costs }) }
    const data = incomeCommitmentFor(r, 10000)
    // 666,67 + 2.400 + 72 + 30 + 25
    expect(data.highest).toBeCloseTo(3193.67, 2)
    expect(data.highest).toBe(installmentAt(r, 0).total)
    expect(data.highestMonth).toBe(1)
    expect(data.overLimit).toBe(true)
  })

  it('sem custos é a prestação do motor', () => {
    const r = simulateFinancing(base)
    expect(incomeCommitmentFor(r, 10000).first).toBe(r.schedule[0].payment)
  })
})
