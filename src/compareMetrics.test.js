import { describe, expect, it } from 'vitest'
import { betterIndex } from '../compareMetrics'

describe('betterIndex', () => {
  it('aponta a coluna menor quando menor é melhor', () => {
    expect(betterIndex({ values: [100, 90], better: 'lower' })).toBe(1)
    expect(betterIndex({ values: [80, 90], better: 'lower' })).toBe(0)
  })

  it('aponta a coluna maior quando maior é melhor', () => {
    expect(betterIndex({ values: [100, 90], better: 'higher' })).toBe(0)
  })

  it('não destaca empates, valores ausentes ou linhas sem critério', () => {
    expect(betterIndex({ values: [100, 100.001], better: 'lower' })).toBe(-1)
    expect(betterIndex({ values: [100, NaN], better: 'lower' })).toBe(-1)
    expect(betterIndex({ values: [100, 90] })).toBe(-1)
  })
})
