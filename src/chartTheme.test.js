import { describe, expect, it } from 'vitest'
import { chartTheme, withAlpha } from './chartTheme'

describe('withAlpha', () => {
  it('converte hex de 6 dígitos em rgba', () => {
    expect(withAlpha('#4a45c2', 0.1)).toBe('rgba(74, 69, 194, 0.1)')
    expect(withAlpha(' #FFFFFF ', 1)).toBe('rgba(255, 255, 255, 1)')
  })

  it('devolve outras cores sem mudar', () => {
    expect(withAlpha('rgba(0, 0, 0, .5)', 0.2)).toBe('rgba(0, 0, 0, .5)')
    expect(withAlpha('red', 0.2)).toBe('red')
  })
})

describe('chartTheme', () => {
  it('tem todas as cores mesmo sem tokens CSS', () => {
    const theme = chartTheme()
    for (const key of ['primary', 'extra', 'total', 'balance', 'b', 'grid', 'text', 'surface']) {
      expect(theme[key]).toBeTruthy()
    }
    expect(theme.series).toHaveLength(4)
  })
})
