import { describe, expect, it } from 'vitest'
import { incomeCommitment, INCOME_LIMIT_SHARE } from './income'
import { simulateFinancing, curvePresets } from './math'
import { computeCost } from './costs'

const base = { property: 300000, down: 60000, months: 360, rate: 0.01, balloons: new Map(), curveControls: [...curvePresets.linear] }

describe('incomeCommitment', () => {
  it('Price: parcela fixa sobre a renda', () => {
    const sim = simulateFinancing({ ...base, mode: 'price' })
    const r = incomeCommitment({ income: 10000, schedule: sim.schedule })
    // PMT = 240000·0,01/(1 − 1,01^−360) = 2.468,63
    expect(r.first).toBeCloseTo(2468.63, 1)
    expect(r.firstShare).toBeCloseTo(0.246863, 4)
    expect(r.overLimit).toBe(false)
    expect(r.limitShare).toBe(INCOME_LIMIT_SHARE)
    expect(r.maxInstallment).toBe(3000)
  })

  it('SAC: a primeira parcela é a maior e define o alerta', () => {
    const sim = simulateFinancing({ ...base, mode: 'sac' })
    const r = incomeCommitment({ income: 10000, schedule: sim.schedule })
    // 240000/360 + 240000·0,01 = 666,67 + 2.400,00
    expect(r.first).toBeCloseTo(3066.67, 2)
    expect(r.highest).toBe(r.first)
    expect(r.highestMonth).toBe(1)
    expect(r.highestShare).toBeCloseTo(0.306667, 5)
    expect(r.overLimit).toBe(true)
    expect(r.minIncome).toBeCloseTo(3066.67 / 0.3, 1)
  })

  it('Curva: a maior parcela vem depois da primeira', () => {
    const sim = simulateFinancing({ ...base, mode: 'growing' })
    const r = incomeCommitment({ income: 10000, schedule: sim.schedule })
    expect(r.highest).toBeGreaterThan(r.first)
    expect(r.highestMonth).toBeGreaterThan(1)
  })

  it('soma seguros e taxa mensal à parcela', () => {
    const sim = simulateFinancing({ ...base, mode: 'price' })
    const cost = computeCost({ principal: 240000, property: 300000, schedule: sim.schedule, costs: { upfront: 0, monthlyAdmin: 25, mipMonthly: 0.02, dfiAnnual: 0.12 } })
    const r = incomeCommitment({ income: 10000, schedule: sim.schedule, costRows: cost.rows })
    // MIP 240000·0,02% = 48; DFI 300000·0,12%/12 = 30; taxa 25
    expect(r.first).toBeCloseTo(2468.63 + 48 + 30 + 25, 1)
  })

  it('limite configurável e no limite exato não alerta', () => {
    const schedule = [{ month: 1, payment: 3000 }]
    expect(incomeCommitment({ income: 10000, schedule }).overLimit).toBe(false)
    expect(incomeCommitment({ income: 10000, schedule, limitShare: 0.25 }).overLimit).toBe(true)
  })

  it('sem renda ou sem tabela devolve null', () => {
    expect(incomeCommitment({ income: 0, schedule: [{ payment: 1 }] })).toBeNull()
    expect(incomeCommitment({ income: Number.NaN, schedule: [{ payment: 1 }] })).toBeNull()
    expect(incomeCommitment({ income: 1000, schedule: [] })).toBeNull()
  })
})
