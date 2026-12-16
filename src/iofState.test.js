import { describe, expect, it } from 'vitest'
import { decodeState, encodeState } from './urlState'
import { DEFAULT_APP_STATE } from './appState'
import { EMPTY_COST_INPUTS } from './engine/costs'

const withCosts = costInputs => ({ ...DEFAULT_APP_STATE, costInputs: { ...EMPTY_COST_INPUTS, ...costInputs } })

describe('IOF e tarifas financiadas na URL', () => {
  it('alíquotas padrão: só iof=1', () => {
    const params = encodeState(withCosts({ iof: '1', iofDaily: '0,0082', iofFixed: '0,38' }))
    expect(params.get('iof')).toBe('1')
    expect(params.get('iofd')).toBeNull()
    expect(params.get('ioff')).toBeNull()
    expect(decodeState(params).costInputs).toMatchObject({ iof: '1', iofDaily: '0,0082', iofFixed: '0,38' })
  })

  it('alíquotas editadas e financiamento ida e volta', () => {
    const params = encodeState(withCosts({ upfront: '1.500,00', iof: '1', iofDaily: '0,0041', iofFixed: '0', financeCharges: '1' }))
    expect(params.get('iofd')).toBe('0.0041')
    expect(params.get('ioff')).toBe('0')
    expect(params.get('fin')).toBe('1')
    expect(decodeState(params).costInputs).toMatchObject({ upfront: '1.500,00', iof: '1', iofDaily: '0,0041', iofFixed: '0', financeCharges: '1' })
  })

  it('IOF desligado não grava nada', () => {
    const params = encodeState(withCosts({ iof: '', iofDaily: '0,0082' }))
    expect(params.get('iof')).toBeNull()
    expect(params.get('iofd')).toBeNull()
  })
})
