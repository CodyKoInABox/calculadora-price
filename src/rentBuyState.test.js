import { describe, expect, it } from 'vitest'
import { DEFAULT_RENT_BUY, decodeRentBuy, encodeRentBuy, solveRentBuy, yearlyRows } from './rentBuyState'
import { decodeState } from './urlState'

const monthly = annual => (1 + annual) ** (1 / 12) - 1
const pmt = (pv, i, n) => pv * i / (1 - (1 + i) ** -n)
const balanceAfter = (pv, i, n, k) => pv * (1 + i) ** k - pmt(pv, i, n) * ((1 + i) ** k - 1) / i

describe('Alugar ou comprar: estado na URL', () => {
  it('sem query abre o exemplo', () => {
    expect(decodeRentBuy('')).toEqual(DEFAULT_RENT_BUY)
    expect(decodeRentBuy('?pv=1&n=2')).toEqual(DEFAULT_RENT_BUY)
  })

  it('ida e volta', () => {
    const state = { ...DEFAULT_RENT_BUY, price: '350.000,00', down: '', purchaseCosts: '', months: '240', rate: '0.9', ratePeriod: 'am', mode: 'sac', rent: '1.500,00', rentAdjust: '5', appreciation: '-1', investReturn: '', horizonYears: '20', ownerCosts: '300,00' }
    const params = encodeRentBuy(state)
    expect(params.toString()).toBe('vi=350000&pz=240&jr=0.9&pj=am&si=sac&lu=1500&rj=5&vz=-1&rd=&hz=20&cm=300')
    expect(decodeRentBuy('?' + params)).toEqual(state)
  })

  it('não usa chaves do simulador', () => {
    expect(decodeState(encodeRentBuy(DEFAULT_RENT_BUY))).toBeNull()
  })
})

describe('Alugar ou comprar: números', () => {
  it('aluguel igual à parcela Price: comprador tem imóvel − saldo, inquilino a entrada + custos rendendo', () => {
    const j = monthly(0.11)
    const P = 400000
    const payment = pmt(P, j, 360)
    const rent = (Math.round(payment * 100) / 100).toFixed(2).replace('.', ',')
    const r = solveRentBuy({ ...DEFAULT_RENT_BUY, rent, rentAdjust: '0', horizonYears: '10' })
    const i = monthly(0.08)
    expect(r.renterWealth).toBeCloseTo(120000 * (1 + i) ** 120, -1)
    const home = 500000 * 1.04 ** 10
    expect(r.propertyValue).toBeCloseTo(home, 0)
    expect(Math.abs(r.balance - balanceAfter(P, j, 360, 120))).toBeLessThan(1)
    expect(Math.abs(r.buyerWealth - (home - balanceAfter(P, j, 360, 120)))).toBeLessThan(2)
  })

  it('sem juros, sem valorização e aluguel zero: no fim do prazo, empate entre imóvel e tudo que foi pago', () => {
    const r = solveRentBuy({ ...DEFAULT_RENT_BUY, rate: '0', months: '120', rent: '0', rentAdjust: '0', appreciation: '0', investReturn: '0', purchaseCosts: '', horizonYears: '10' })
    expect(r.buyerWealth).toBeCloseTo(500000, 2)
    expect(r.renterWealth).toBeCloseTo(500000, 2)
    expect(r.winner).toBe('tie')
  })

  it('compra à vista não precisa de financiamento', () => {
    const r = solveRentBuy({ ...DEFAULT_RENT_BUY, down: '500.000,00', rate: '' })
    expect(r.error).toBeUndefined()
    expect(r.financed).toBe(false)
    expect(r.firstPayment).toBe(0)
  })

  it('primeira parcela do exemplo = PMT', () => {
    expect(solveRentBuy(DEFAULT_RENT_BUY).firstPayment).toBeCloseTo(pmt(400000, monthly(0.11), 360), 2)
  })

  it('ano a ano: uma linha no fim de cada ano', () => {
    const r = solveRentBuy(DEFAULT_RENT_BUY)
    const rows = yearlyRows(r.months)
    expect(rows).toHaveLength(10)
    expect(rows[9].year).toBe(10)
    expect(rows[9].buyerWealth).toBe(r.buyerWealth)
  })

  it('erros', () => {
    expect(solveRentBuy({ ...DEFAULT_RENT_BUY, horizonYears: '0' }).error).toMatch(/horizonte/)
    expect(solveRentBuy({ ...DEFAULT_RENT_BUY, rate: '' }).error).toMatch(/juros/)
    expect(solveRentBuy({ ...DEFAULT_RENT_BUY, down: '600.000,00' }).error).toBeTruthy()
  })
})
