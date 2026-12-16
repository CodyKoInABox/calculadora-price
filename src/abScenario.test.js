import { describe, expect, it } from 'vitest'
import { decodeState, encodeState } from './urlState'
import { createInitialScenarioState } from './scenarioReducer'
import { runScenario } from './appState'
import { EMPTY_COST_INPUTS } from './engine/costs'

const base = { downPayment: '60.000,00', months: 120, interest: 1, ratePeriod: 'am', balloonEnabled: false, balloons: [], extraEffect: 'payment' }

describe('A vs B com sistema e custos por proposta', () => {
  it('runs proposal B on SAC with the closed-form SAC installments', () => {
    const out = runScenario(300000, { ...base, system: 'sac' })
    const principal = 240000
    const amort = principal / 120
    expect(out.schedule[0].payment).toBeCloseTo(amort + principal * 0.01, 2) // 2.000 + 2.400
    expect(out.schedule[119].payment).toBeCloseTo(amort + amort * 0.01, 2) // 2.000 + 20
    expect(out.totalInterest).toBeCloseTo(principal * 0.01 * (120 + 1) / 2, 1) // 145.200
  })

  it('keeps Price as the default system', () => {
    const out = runScenario(300000, base)
    const pmt = 240000 * 0.01 / (1 - 1.01 ** -120)
    expect(out.schedule[0].payment).toBeCloseTo(pmt, 2)
    expect(Math.abs(out.schedule[60].payment - pmt)).toBeLessThanOrEqual(0.011)
  })

  it('round-trips system and costs of each proposal through the URL', () => {
    const state = {
      ...createInitialScenarioState(),
      mode: 'ab',
      scenarioA: { ...base },
      scenarioB: { ...base, system: 'sac', costInputs: { ...EMPTY_COST_INPUTS, mipMonthly: '0,03', monthlyAdmin: '25,00' } }
    }
    const query = encodeState(state).toString()
    expect(query).toContain('bs=sac')
    expect(query).toContain('bmip=0.03')
    expect(query).not.toContain('as=')
    const decoded = decodeState(query)
    expect(decoded.scenarioA.system).toBeUndefined()
    expect(decoded.scenarioA.costInputs).toBeUndefined()
    expect(decoded.scenarioB.system).toBe('sac')
    expect(decoded.scenarioB.costInputs.mipMonthly).toBe('0,03')
    expect(decoded.scenarioB.costInputs.monthlyAdmin).toBe('25,00')
  })

  it('still reads old A vs B links (both Price, no per-proposal costs)', () => {
    const decoded = decodeState('?m=ab&an=60&bn=48&bi=0.9')
    expect(decoded.mode).toBe('ab')
    expect(decoded.scenarioA.system).toBeUndefined()
    expect(decoded.scenarioB.months).toBe(48)
    expect(decoded.scenarioB.costInputs).toBeUndefined()
  })
})
