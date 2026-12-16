import { describe, expect, it } from 'vitest'
import { decodeRateFinder, DEFAULT_RATE_FINDER, encodeRateFinder, simulatorParamsFor, solveRateFinder } from './rateFinderState'
import { decodeState } from './urlState'
import { parseMoney, simulateFinancing, curvePresets } from './engine/math'

describe('estado de "Descobrir a taxa"', () => {
  it('ida e volta pela URL', () => {
    const state = { cashPrice: '10.000,00', downPayment: '1.000,00', installments: '12', payment: '900,00', firstAtStart: true, fees: '50,00' }
    const params = encodeRateFinder(state)
    expect(params.toString()).toBe('preco=10000&entrada=1000&parcelas=12&parcela=900&ato=1&tarifas=50')
    expect(decodeRateFinder(`?${params}`)).toEqual(state)
  })

  it('URL sem os dados da página usa o exemplo padrão', () => {
    expect(decodeRateFinder('?pv=300000&n=360')).toEqual(DEFAULT_RATE_FINDER)
  })

  it('o exemplo padrão resolve uma taxa positiva', () => {
    const r = solveRateFinder(DEFAULT_RATE_FINDER)
    expect(r.error).toBeUndefined()
    expect(r.monthlyRate).toBeGreaterThan(0)
  })

  it('"Simular com essa taxa" reproduz a parcela no simulador', () => {
    const state = { cashPrice: '10.000,00', downPayment: '', installments: '12', payment: '1.000,00', firstAtStart: false, fees: '' }
    const result = solveRateFinder(state)
    const decoded = decodeState(simulatorParamsFor(state, result))
    const sim = simulateFinancing({
      property: parseMoney(decoded.propertyValue), down: parseMoney(decoded.downPayment ?? '0'), months: decoded.months,
      rate: decoded.interest / 100, mode: 'price', balloons: new Map(), curveControls: [...curvePresets.linear]
    })
    expect(sim.schedule[0].payment).toBeCloseTo(1000, 0)
  })

  it('primeira parcela no ato vira entrada e o prazo cai uma parcela', () => {
    const state = { cashPrice: '2.000,00', downPayment: '', installments: '10', payment: '230,00', firstAtStart: true, fees: '' }
    const params = simulatorParamsFor(state, solveRateFinder(state))
    expect(params.get('dp')).toBe('230')
    expect(params.get('n')).toBe('9')
  })
})
