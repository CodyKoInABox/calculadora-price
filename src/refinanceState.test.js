import { describe, expect, it } from 'vitest'
import { DEFAULT_REFINANCE, decodeRefinance, encodeRefinance, solveRefinance } from './refinanceState'
import { decodeState } from './urlState'

const pmt = (pv, i, n) => pv * i / (1 - (1 + i) ** -n)
const monthly = annual => (1 + annual) ** (1 / 12) - 1

describe('Portabilidade: estado na URL', () => {
  it('sem query abre o exemplo', () => {
    expect(decodeRefinance('')).toEqual(DEFAULT_REFINANCE)
    expect(decodeRefinance('?pv=1000&n=12')).toEqual(DEFAULT_REFINANCE)
  })

  it('ida e volta', () => {
    const state = { ...DEFAULT_REFINANCE, balance: '150.000,50', currentRate: '1.1', currentPeriod: 'am', currentMonths: '200', currentMode: 'sac', newRate: '9.5', newMonths: '240', newMode: 'sac', upfront: '', financed: '2.500,00', correction: '1.5', discount: '8' }
    const params = encodeRefinance(state)
    expect(params.toString()).toBe('sd=150000.5&ja=1.1&pa=am&na=200&sa=sac&jn=9.5&nn=240&sn=sac&cf=2500&cor=1.5&dr=8')
    expect(decodeRefinance('?' + params)).toEqual(state)
  })

  it('não usa chaves do simulador', () => {
    expect(decodeState(encodeRefinance(DEFAULT_REFINANCE))).toBeNull()
  })

  it('valores inválidos voltam ao padrão', () => {
    const s = decodeRefinance('?sd=100000&ja=x&na=-3&sn=abc')
    expect(s.currentRate).toBe(DEFAULT_REFINANCE.currentRate)
    expect(s.currentMonths).toBe(DEFAULT_REFINANCE.currentMonths)
    expect(s.newMode).toBe('price')
    expect(s.upfront).toBe('')
  })
})

describe('Portabilidade: números', () => {
  it('exemplo padrão: parcelas Price, economia e retorno batem com as fórmulas', () => {
    const r = solveRefinance(DEFAULT_REFINANCE)
    const oldPmt = pmt(200000, monthly(0.12), 300)
    const newPmt = pmt(200000, monthly(0.10), 300)
    expect(r.currentFirst).toBeCloseTo(oldPmt, 2)
    expect(r.newFirst).toBeCloseTo(newPmt, 2)
    // totais com a última parcela ajustada: diferença de centavos
    expect(Math.abs(r.savings - (300 * (oldPmt - newPmt) - 3000))).toBeLessThan(1)
    expect(r.breakEvenMonth).toBe(Math.ceil(3000 / (oldPmt - newPmt)))
    expect(r.longerTerm).toBe(false)
  })

  it('custos financiados entram no saldo do novo contrato', () => {
    const r = solveRefinance({ ...DEFAULT_REFINANCE, upfront: '', financed: '5.000,00', newRate: '1', newPeriod: 'am', newMonths: '120' })
    expect(r.newFirst).toBeCloseTo(pmt(205000, 0.01, 120), 2)
    expect(r.breakEvenMonth).toBe(0)
  })

  it('prazo maior: parcela menor e mesmo assim pode custar mais', () => {
    const r = solveRefinance({ ...DEFAULT_REFINANCE, newRate: '11.5', newMonths: '420', upfront: '' })
    expect(r.newFirst).toBeLessThan(r.currentFirst)
    expect(r.longerTerm).toBe(true)
    expect(r.savings).toBeLessThan(0)
  })

  it('SAC na proposta: 1ª parcela = amortização + juros do 1º mês', () => {
    const r = solveRefinance({ ...DEFAULT_REFINANCE, newMode: 'sac', newRate: '1', newPeriod: 'am', newMonths: '200', upfront: '' })
    expect(r.newFirst).toBeCloseTo(200000 / 200 + 2000, 2)
  })

  it('taxa de desconto igual à nova taxa: valor presente das parcelas novas = saldo', () => {
    const r = solveRefinance({ ...DEFAULT_REFINANCE, upfront: '', discount: '10' })
    // VP(parcelas atuais a 10%) − saldo
    const i = monthly(0.10)
    const oldPmt = pmt(200000, monthly(0.12), 300)
    const pvOld = oldPmt * (1 - (1 + i) ** -300) / i
    expect(Math.abs(r.presentValueSavings - (pvOld - 200000))).toBeLessThan(1)
  })

  it('erros: taxa em branco', () => {
    expect(solveRefinance({ ...DEFAULT_REFINANCE, newRate: '' }).error).toMatch(/proposta/)
  })
})
