import { describe, expect, it } from 'vitest'
import { compareRentVsBuy } from './rentVsBuy'
import { curvePresets, simulateFinancing } from './math'

const fv = (r, n) => ((1 + r) ** n - 1) / r

describe('compareRentVsBuy', () => {
  it('compra à vista: comprador investe o aluguel que não paga', () => {
    const r = compareRentVsBuy({ propertyPrice: 500000, down: 500000, rent: 2500, investReturnAnnual: 0.1, horizonMonths: 120 })
    const i = 1.1 ** (1 / 12) - 1
    expect(r.renterWealth).toBeCloseTo(500000 * 1.1 ** 10, 0)
    expect(r.buyerWealth).toBeCloseTo(500000 + 2500 * fv(i, 120), 0)
    expect(r.winner).toBe(r.buyerWealth > r.renterWealth ? 'buy' : 'rent')
  })

  it('valorização anual efetiva composta mês a mês', () => {
    const r = compareRentVsBuy({ propertyPrice: 400000, down: 400000, rent: 0, appreciationAnnual: 0.05, horizonMonths: 36 })
    expect(r.propertyValue).toBeCloseTo(400000 * 1.05 ** 3, 1)
    expect(r.buyerWealth).toBeCloseTo(400000 * 1.05 ** 3, 1)
  })

  it('financiado com aluguel zero e rendimento = taxa do contrato: empate no fim do prazo', () => {
    // Quem aluga investe a entrada e cada parcela à taxa i: entrada·(1+i)^n + PMT·s(n,i) = P·(1+i)^n
    const i = 0.008
    const sim = simulateFinancing({ property: 300000, down: 60000, months: 120, rate: i, mode: 'price', balloons: new Map(), curveControls: [...curvePresets.linear] })
    const r = compareRentVsBuy({
      propertyPrice: 300000, down: 60000, schedule: sim.schedule, rent: 0,
      investReturnAnnual: (1 + i) ** 12 - 1, appreciationAnnual: (1 + i) ** 12 - 1, horizonMonths: 120
    })
    expect(r.balance).toBe(0)
    expect(r.renterWealth).toBeCloseTo(300000 * (1 + i) ** 120, -1)
    expect(Math.abs(r.difference)).toBeLessThan(5)
  })

  it('custos de compra vão para o investimento de quem aluga', () => {
    const a = compareRentVsBuy({ propertyPrice: 100000, down: 100000, rent: 0, horizonMonths: 12 })
    const b = compareRentVsBuy({ propertyPrice: 100000, down: 100000, purchaseCosts: 4000, rent: 0, horizonMonths: 12 })
    expect(b.renterWealth - a.renterWealth).toBeCloseTo(4000, 6)
    expect(b.buyerWealth).toBe(a.buyerWealth)
    expect(b.totalBuyerOutflow).toBe(104000)
  })

  it('aluguel reajustado uma vez por ano', () => {
    const r = compareRentVsBuy({ propertyPrice: 100000, down: 100000, rent: 1000, rentAdjustAnnual: 0.1, horizonMonths: 25 })
    expect(r.months[11].rent).toBe(1000)
    expect(r.months[12].rent).toBe(1100)
    expect(r.months[24].rent).toBe(1210)
    expect(r.totalRent).toBeCloseTo(12 * 1000 + 12 * 1100 + 1210, 6)
  })

  it('depois de quitar, quem comprou investe o aluguel economizado', () => {
    const sim = simulateFinancing({ property: 100000, down: 20000, months: 12, rate: 0.01, mode: 'price', balloons: new Map(), curveControls: [...curvePresets.linear] })
    const r = compareRentVsBuy({ propertyPrice: 100000, down: 20000, schedule: sim.schedule, rent: 500, horizonMonths: 24 })
    expect(r.months[12].buyerOutflow).toBe(0)
    expect(r.balance).toBe(0)
    expect(r.buyLeadMonth).not.toBeNull()
  })

  it('seguros, balões e custos do dono entram na saída de quem compra', () => {
    const schedule = [{ payment: 1000, balloon: 500, balance: 0 }]
    const r = compareRentVsBuy({ propertyPrice: 2000, down: 500, schedule, costRows: [{ mip: 10, dfi: 5, admin: 25 }], rent: 0, horizonMonths: 1, ownerMonthlyCosts: 100 })
    expect(r.months[0].buyerOutflow).toBe(1640)
    expect(r.renterWealth).toBeCloseTo(500 + 1640, 6)
  })

  it('erros de entrada', () => {
    const ok = { propertyPrice: 100000, down: 100000, rent: 1000, horizonMonths: 12 }
    expect(compareRentVsBuy({ ...ok, propertyPrice: 0 }).error).toBeTruthy()
    expect(compareRentVsBuy({ ...ok, down: 200000 }).error).toBeTruthy()
    expect(compareRentVsBuy({ ...ok, rent: -1 }).error).toBeTruthy()
    expect(compareRentVsBuy({ ...ok, horizonMonths: 0 }).error).toBeTruthy()
    expect(compareRentVsBuy({ ...ok, horizonMonths: 601 }).error).toBeTruthy()
    expect(compareRentVsBuy({ ...ok, down: 50000 }).error).toMatch(/tabela/)
    expect(compareRentVsBuy({ ...ok, investReturnAnnual: -0.5 }).error).toBeTruthy()
  })
})
