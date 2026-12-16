import { describe, expect, it } from 'vitest'
import { decodeState, encodeState } from './urlState'
import { applyDecoded, createInitialScenarioState } from './scenarioReducer'
import { DEFAULT_APP_STATE } from './appState'

const state = overrides => ({ ...DEFAULT_APP_STATE, ...overrides })

describe('renda mensal no estado', () => {
  it('ida e volta pela URL com renda', () => {
    const params = encodeState(state({ mode: 'sac', advanced: { ...DEFAULT_APP_STATE.advanced, income: '12.500,00' } }))
    expect(params.get('renda')).toBe('12500')
    expect(decodeState(params).advanced).toEqual({ income: '12.500,00' })
  })

  it('renda e correção juntas na mesma URL', () => {
    const decoded = decodeState('?ix=4.5&renda=8000')
    expect(decoded.advanced).toEqual({ indexOn: true, indexRate: '4,5', income: '8.000,00' })
    const { state: next } = applyDecoded(createInitialScenarioState(), decoded)
    expect(next.advanced).toEqual({ indexOn: true, indexRate: '4,5', income: '8.000,00' })
  })

  it('sem renda não grava o parâmetro e links antigos abrem sem renda', () => {
    expect(encodeState(state({})).get('renda')).toBeNull()
    const { state: next } = applyDecoded(createInitialScenarioState(), decodeState('?n=120'))
    expect(next.advanced.income).toBe('')
  })
})
