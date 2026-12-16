import { describe, expect, it } from 'vitest'
import { parseChargeInputs, simulateWithCharges, withUpfrontIof } from './charges'
import { curvePresets, simulateFinancing } from './engine/math'
import { computeIof } from './engine/iof'
import { computeCost, monthlyIrr } from './engine/costs'

const input = { property: 12000, down: 2000, months: 12, rate: 0.02, mode: 'price', balloons: new Map(), curveControls: [...curvePresets.linear] }
const pf = parseChargeInputs({ iof: '1' }).iof

describe('parseChargeInputs', () => {
  it('padrão PF: 0,0082% ao dia e 0,38% fixo; desligado = null', () => {
    expect(pf.dailyRate).toBeCloseTo(0.000082, 12)
    expect(pf.fixedRate).toBeCloseTo(0.0038, 12)
    expect(pf.maxDays).toBe(365)
    expect(parseChargeInputs({}).iof).toBeNull()
    expect(parseChargeInputs({ iof: '1', iofDaily: '0,0041', iofFixed: '0' }).iof).toMatchObject({ dailyRate: 0.000041, fixedRate: 0 })
    expect(parseChargeInputs({ financeCharges: '1' }).finance).toBe(true)
  })
})

describe('simulateWithCharges', () => {
  it('sem IOF e sem financiar: igual ao motor', () => {
    expect(simulateWithCharges(input, {})).toEqual(simulateFinancing(input))
    expect(simulateWithCharges(input, { finance: true, fees: 0 })).toEqual(simulateFinancing(input))
  })

  it('IOF à parte: tabela igual, IOF pago no ato', () => {
    const out = simulateWithCharges(input, { iof: pf })
    const base = simulateFinancing(input)
    expect(out.schedule).toEqual(base.schedule)
    const expected = computeIof({ principal: 10000, schedule: base.schedule, rates: pf }).total
    expect(out.charges).toMatchObject({ iof: expected, financed: 0, upfrontIof: expected })
  })

  it('IOF e tarifas financiados: principal − IOF − tarifas = valor pedido (até 1 centavo)', () => {
    const out = simulateWithCharges(input, { iof: pf, finance: true, fees: 300 })
    expect(out.property).toBe(12000)
    expect(out.down).toBe(2000)
    expect(Math.abs(out.principal - out.charges.iof - 300 - 10000)).toBeLessThanOrEqual(0.011)
    expect(out.charges.financed).toBeCloseTo(out.principal - 10000, 2)
    expect(out.charges.upfrontIof).toBe(0)
    // CET: recebe 10 mil, paga as parcelas sobre o principal maior
    const cost = computeCost({ principal: out.principal, property: 12000, schedule: out.schedule, costs: { upfront: 0, monthlyAdmin: 0, mipMonthly: 0, dfiAnnual: 0 }, withheld: out.charges.financed })
    expect(cost.cetMonthly).toBeCloseTo(monthlyIrr(10000, out.schedule.map(row => row.payment)), 10)
    expect(cost.cetMonthly).toBeGreaterThan(0.02)
  })

  it('financiar só tarifas, sem IOF', () => {
    const out = simulateWithCharges(input, { finance: true, fees: 500 })
    expect(out.principal).toBe(10500)
    expect(out.charges).toMatchObject({ iof: 0, financed: 500 })
  })

  it('withUpfrontIof acrescenta IOF a um resultado pronto', () => {
    const base = simulateFinancing(input)
    expect(withUpfrontIof(base, null)).toBe(base)
    expect(withUpfrontIof(base, pf).charges.upfrontIof).toBeGreaterThan(38)
  })
})
