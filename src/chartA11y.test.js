import { describe, expect, it } from 'vitest'
import { describeChart } from './chartA11y'
import { brl } from './format'

const R = v => brl.format(v)

describe('describeChart', () => {
  it('describes each line series by start, end and maximum', () => {
    const text = describeChart('Evolução', {
      type: 'line',
      labels: ['M1', 'M2', 'M3'],
      datasets: [
        { label: 'Parcela', data: [100, 120, 110] },
        { label: 'Extra', data: [0, 0, 0] }
      ]
    })
    expect(text).toBe(`Evolução. Parcela: de ${R(100)} (mês 1) a ${R(110)} (mês 3), máximo ${R(120)} (mês 2).`)
  })

  it('describes doughnut slices with value and share', () => {
    const text = describeChart('Composição', { type: 'doughnut', labels: ['Principal', 'Juros'], datasets: [{ data: [300, 100] }] })
    expect(text).toBe(`Composição. Principal ${R(300)} (75%); Juros ${R(100)} (25%).`)
  })

  it('falls back to the title without data', () => {
    expect(describeChart('Vazio', { type: 'line', labels: [], datasets: [] })).toBe('Vazio')
    expect(describeChart('Vazio', { type: 'doughnut', labels: [], datasets: [{ data: [] }] })).toBe('Vazio')
  })
})
