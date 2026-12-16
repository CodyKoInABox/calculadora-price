import { describe, expect, it } from 'vitest'
import { downPaymentHint, termInYears } from './formHints'

describe('termInYears', () => {
  it('converte meses em anos e meses', () => {
    expect(termInYears(36)).toBe('3 anos')
    expect(termInYears('12')).toBe('1 ano')
    expect(termInYears(40)).toBe('3 anos e 4 meses')
    expect(termInYears(1)).toBe('1 mês')
    expect(termInYears(420)).toBe('35 anos')
  })

  it('ignora prazo vazio ou inválido', () => {
    expect(termInYears('')).toBeNull()
    expect(termInYears(0)).toBeNull()
    expect(termInYears('abc')).toBeNull()
  })
})

describe('downPaymentHint', () => {
  it('mostra o percentual da entrada e o valor financiado', () => {
    expect(downPaymentHint('300.000,00', '60.000,00')).toBe('20% do valor · financia R$ 240.000,00')
    expect(downPaymentHint('450.000,00', '100.000,00')).toBe('22,2% do valor · financia R$ 350.000,00')
  })

  it('não mostra nada quando a entrada é maior que o bem ou o bem é zero', () => {
    expect(downPaymentHint('100.000,00', '150.000,00')).toBeUndefined()
    expect(downPaymentHint('0,00', '0,00')).toBeUndefined()
  })
})
