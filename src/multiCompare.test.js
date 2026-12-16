import { describe, expect, it } from 'vitest'
import { curvePresets, simulateFinancing } from './engine/math'
import { compareSavedScenarios, runSavedEntries, runSavedScenario, MAX_COMPARE } from './multiCompare'
import { EMPTY_COST_INPUTS } from './engine/costs'
import { encodeState } from './urlState'

function query(overrides) {
  return encodeState({
    propertyValue: '300.000,00',
    downPayment: '60.000,00',
    months: 120,
    interest: 1,
    ratePeriod: 'am',
    mode: 'price',
    direction: 'forward',
    extraEffect: 'payment',
    balloonEnabled: false,
    balloons: [],
    activePreset: 'linear',
    curveControls: [...curvePresets.linear],
    ...overrides
  }).toString()
}

describe('runSavedScenario', () => {
  it('matches the engine called directly with the same inputs', () => {
    const run = runSavedScenario(query({}))
    const direct = simulateFinancing({
      property: 300000,
      down: 60000,
      months: 120,
      rate: 0.01,
      mode: 'price',
      balloons: new Map(),
      curveControls: [...curvePresets.linear],
      extraEffect: 'payment'
    })
    expect(run.error).toBeUndefined()
    expect(run.result.principal).toBe(direct.principal)
    expect(run.result.totalInterest).toBe(direct.totalInterest)
    expect(run.modeLabel).toBe('Price')
    expect(run.rateLabel).toBe('1% a.m.')
  })

  it('uses SACRE with TR when the saved scenario has them', () => {
    const run = runSavedScenario(query({ sacre: true, trRate: '0,2' }))
    expect(run.modeLabel).toBe('SACRE')
    expect(run.result.totalCorrection).toBeGreaterThan(0)
  })

  it('ignores SACRE for non-price modes', () => {
    const run = runSavedScenario(query({ mode: 'growing', sacre: true, trRate: '0,2' }))
    expect(run.modeLabel).toBe('Curva')
    expect(run.result.totalCorrection).toBe(0)
  })

  it('keeps SAC from the saved scenario', () => {
    const run = runSavedScenario(query({ mode: 'sac' }))
    expect(run.modeLabel).toBe('SAC')
    const first = run.result.schedule[0]
    const last = run.result.schedule.at(-1)
    expect(first.payment).toBeGreaterThan(last.payment)
    expect(first.amortization).toBeCloseTo(run.result.principal / run.result.months, 2)
  })

  it('reports a cost summary with CET', () => {
    const run = runSavedScenario(query({ costInputs: { upfront: '2.000,00', monthlyAdmin: '', mipMonthly: '', dfiAnnual: '' } }))
    expect(run.cost.totalCost).toBeGreaterThan(0)
    expect(Number.isFinite(run.cost.cetAnnual)).toBe(true)
  })

  it('returns an error for an invalid scenario instead of throwing', () => {
    const run = runSavedScenario(query({ downPayment: '400.000,00' }))
    expect(run.error).toBeDefined()
  })
})

describe('compareSavedScenarios', () => {
  it('caps the selection and keeps names', () => {
    const items = Array.from({ length: MAX_COMPARE + 2 }, (_, i) => ({ id: `${i}`, name: `c${i}`, query: query({}) }))
    const out = compareSavedScenarios(items)
    expect(out).toHaveLength(MAX_COMPARE)
    expect(out[0].name).toBe('c0')
  })
})

describe('saved comparisons keep their mode', () => {
  it('expands a saved Price × SAC into Price and SAC (closed forms)', () => {
    const entries = runSavedEntries(query({ mode: 'compare' }))
    expect(entries.map(e => e.suffix)).toEqual(['Price', 'SAC'])
    const [price, sac] = entries
    const pmt = 240000 * 0.01 / (1 - 1.01 ** -120)
    expect(price.modeLabel).toBe('Price')
    expect(price.result.schedule[0].payment).toBeCloseTo(pmt, 2)
    expect(sac.modeLabel).toBe('SAC')
    expect(sac.result.schedule[0].payment).toBeCloseTo(2000 + 2400, 2)
    expect(sac.result.totalInterest).toBeCloseTo(240000 * 0.01 * 121 / 2, 1)
  })

  it('expands a saved A vs B into A and B with their own system and costs', () => {
    const q = query({
      mode: 'ab',
      scenarioA: { downPayment: '60.000,00', months: 120, interest: 1, ratePeriod: 'am', balloonEnabled: false, balloons: [], extraEffect: 'payment' },
      scenarioB: {
        downPayment: '80.000,00', months: 60, interest: 0.9, ratePeriod: 'am', balloonEnabled: false, balloons: [], extraEffect: 'payment',
        system: 'sac', costInputs: { ...EMPTY_COST_INPUTS, monthlyAdmin: '25,00' }
      }
    })
    const [a, b] = runSavedEntries(q)
    expect(a.suffix).toBe('A')
    expect(a.modeLabel).toBe('Price')
    expect(a.result.principal).toBe(240000)
    expect(a.cost.totalCost).toBe(0)
    expect(b.suffix).toBe('B')
    expect(b.modeLabel).toBe('SAC')
    expect(b.result.principal).toBe(220000)
    expect(b.result.schedule[0].payment).toBeCloseTo(220000 / 60 + 220000 * 0.009, 2)
    expect(b.cost.totalAdmin).toBeCloseTo(25 * 60, 2)
  })

  it('names the expanded rows after the saved scenario', () => {
    const out = compareSavedScenarios([
      { id: '1', name: 'Banco X', query: query({ mode: 'compare' }) },
      { id: '2', name: 'Simples', query: query({}) }
    ])
    expect(out.map(o => o.name)).toEqual(['Banco X · Price', 'Banco X · SAC', 'Simples'])
    expect(new Set(out.map(o => o.id)).size).toBe(3)
  })
})
