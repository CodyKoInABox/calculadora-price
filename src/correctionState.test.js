import { describe, expect, it } from 'vitest'
import { decodeState, encodeState } from './urlState'
import { runSavedScenario } from './multiCompare'
import { applyDecoded, createInitialScenarioState } from './scenarioReducer'
import { indexMonthlyRate } from './components/CorrectionOptions'
import { DEFAULT_APP_STATE } from './appState'

const state = overrides => ({ ...DEFAULT_APP_STATE, ...overrides })

describe('correção monetária (TR/IPCA) no estado', () => {
  it('índice anual vira taxa mensal equivalente', () => {
    expect(indexMonthlyRate('4,5')).toBeCloseTo(1.045 ** (1 / 12) - 1, 12)
    expect(indexMonthlyRate('')).toBe(0)
    expect(indexMonthlyRate('abc')).toBe(0)
    expect(indexMonthlyRate('-1')).toBe(0)
  })

  it('ida e volta pela URL com ix (Price, SAC e Price × SAC)', () => {
    for (const mode of ['price', 'sac', 'compare']) {
      const params = encodeState(state({ mode, advanced: { indexOn: true, indexRate: '4,5' } }))
      expect(params.get('ix')).toBe('4.5')
      expect(decodeState(params).advanced).toEqual({ indexOn: true, indexRate: '4,5' })
    }
  })

  it('não grava ix desligado, na Curva, no A vs B ou com SACRE', () => {
    const on = { indexOn: true, indexRate: '4,5' }
    expect(encodeState(state({ advanced: { indexOn: false, indexRate: '4,5' } })).get('ix')).toBeNull()
    expect(encodeState(state({ mode: 'growing', advanced: on })).get('ix')).toBeNull()
    expect(encodeState(state({ mode: 'ab', advanced: on })).get('ix')).toBeNull()
    expect(encodeState(state({ sacre: true, advanced: on })).get('ix')).toBeNull()
  })

  it('links antigos sem ix carregam a correção desligada', () => {
    const { state: next } = applyDecoded(createInitialScenarioState(), decodeState('?pv=300000&n=360'))
    expect(next.advanced).toMatchObject({ indexOn: false, indexRate: '' })
  })

  it('cenário salvo com ix aplica a correção', () => {
    const query = encodeState(state({ mode: 'sac', advanced: { indexOn: true, indexRate: '4,5' } })).toString()
    const run = runSavedScenario(query)
    expect(run.modeLabel).toBe('SAC')
    expect(run.result.totalCorrection).toBeGreaterThan(0)
  })
})
