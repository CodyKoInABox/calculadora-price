import { describe, expect, it } from 'vitest'
import { computeIof, DEFAULT_IOF_RATES, grossUpFinanced } from './iof'
import { simulateFinancing, curvePresets } from './math'
import { computeCost, monthlyIrr } from './costs'

const flat = (principal, months) =>
  Array.from({ length: months }, (_, i) => ({ month: i + 1, amortization: principal / months }))

const sim = (principal, months, rate, mode = 'price', correctionRate = 0) =>
  simulateFinancing({ property: principal, down: 0, months, rate, mode, balloons: new Map(), curveControls: [...curvePresets.linear], correctionRate })

describe('computeIof', () => {
  it('12 parcelas iguais de principal: conta feita à mão', () => {
    // fixo 10000·0,38% = 38; diário 833,33·0,0082%·30·(1+…+12) = 25000·78·0,000082 = 159,90
    const r = computeIof({ principal: 10000, schedule: flat(10000, 12) })
    expect(r.fixed).toBe(38)
    expect(r.daily).toBeCloseTo(159.9, 2)
    expect(r.total).toBeCloseTo(197.9, 2)
    expect(r.effectiveRate).toBeCloseTo(0.01979, 6)
  })

  it('limita a 365 dias: 24 parcelas', () => {
    // dias: 30·(1+…+12) + 12·365 = 2340 + 4380 = 6720; 416,67·6720·0,000082 = 229,60
    const r = computeIof({ principal: 10000, schedule: flat(10000, 24) })
    expect(r.daily).toBeCloseTo(229.6, 2)
    expect(r.total).toBeCloseTo(267.6, 2)
  })

  it('prazo longo fica perto do teto de 0,0082%·365 + 0,38% = 3,373%', () => {
    const r = computeIof({ principal: 100000, schedule: flat(100000, 360) })
    expect(r.effectiveRate).toBeLessThan(0.0082e-2 * 365 + 0.0038)
    expect(r.effectiveRate).toBeGreaterThan(0.032)
  })

  it('usa a amortização da tabela Price do motor', () => {
    const s = sim(10000, 12, 0.02)
    const expected = s.schedule.reduce((sum, row) => sum + row.amortization * 0.000082 * 30 * row.month, 0) + 38
    const r = computeIof({ principal: 10000, schedule: s.schedule })
    expect(r.total).toBeCloseTo(expected, 1)
    // Price amortiza mais no fim: IOF diário maior que o de parcelas iguais de principal
    expect(r.daily).toBeGreaterThan(159.9)
  })

  it('alíquotas editáveis (PJ 0,0041% ao dia, sem fixo)', () => {
    const r = computeIof({ principal: 10000, schedule: flat(10000, 12), rates: { dailyRate: 0.000041, fixedRate: 0 } })
    expect(r.fixed).toBe(0)
    expect(r.daily).toBeCloseTo(79.95, 2)
  })

  it('com correção monetária a base é reescalada para o principal', () => {
    const schedule = flat(10000, 12).map(row => ({ ...row, amortization: row.amortization * 1.1 }))
    expect(computeIof({ principal: 10000, schedule }).total).toBeCloseTo(197.9, 2)
  })

  it('recusa alíquotas e entradas inválidas', () => {
    expect(computeIof({ principal: 10000, schedule: flat(10000, 12), rates: { dailyRate: -1 } }).error).toBeTruthy()
    expect(computeIof({ principal: 0, schedule: flat(1, 1) }).error).toBeTruthy()
    expect(computeIof({ principal: 1000, schedule: [] }).error).toBeTruthy()
    expect(DEFAULT_IOF_RATES).toEqual({ dailyRate: 0.000082, fixedRate: 0.0038, maxDays: 365 })
  })
})

describe('grossUpFinanced', () => {
  const iofFor = months => principal => computeIof({ principal, schedule: sim(principal, months, 0.02).schedule }).total

  it('IOF financiado: bruto − IOF(bruto) = líquido, até 1 centavo', () => {
    const r = grossUpFinanced({ net: 10000, iofFor: iofFor(12) })
    expect(Math.abs(r.principal - r.iof - 10000)).toBeLessThanOrEqual(0.011)
    expect(r.withheld).toBeCloseTo(r.iof, 1)
    expect(r.iof).toBeGreaterThan(197.9)
  })

  it('tarifas financiadas somam ao bruto', () => {
    const r = grossUpFinanced({ net: 10000, financedFees: 500, iofFor: iofFor(12) })
    expect(Math.abs(r.principal - r.iof - 10500)).toBeLessThanOrEqual(0.011)
    expect(r.withheld).toBeCloseTo(500 + r.iof, 1)
  })

  it('IOF pago à parte: bruto = líquido + tarifas', () => {
    const r = grossUpFinanced({ net: 10000, financedFees: 300, financeIof: false, iofFor: iofFor(12) })
    expect(r.principal).toBe(10300)
    expect(r.withheld).toBe(300)
  })

  it('recusa líquido inválido', () => {
    expect(grossUpFinanced({ net: 0, iofFor: () => 0 }).error).toBeTruthy()
    expect(grossUpFinanced({ net: 10, financedFees: -1, iofFor: () => 0 }).error).toBeTruthy()
  })
})

describe('CET com IOF e tarifas financiados', () => {
  it('withheld reduz o líquido e eleva o CET acima da taxa', () => {
    const g = grossUpFinanced({ net: 10000, financedFees: 200, iofFor: principal => computeIof({ principal, schedule: sim(principal, 12, 0.02).schedule }).total })
    const s = sim(g.principal, 12, 0.02)
    const cost = computeCost({ principal: g.principal, property: g.principal, schedule: s.schedule, withheld: g.withheld })
    const payments = s.schedule.map(row => row.payment)
    expect(cost.cetMonthly).toBeCloseTo(monthlyIrr(10000, payments), 12)
    expect(cost.cetMonthly).toBeGreaterThan(0.02)
    expect(cost.withheld).toBeCloseTo(g.withheld, 2)
  })

  it('sem withheld o CET continua igual ao de antes', () => {
    const s = sim(10000, 12, 0.02)
    const cost = computeCost({ principal: 10000, property: 10000, schedule: s.schedule })
    expect(cost.cetMonthly).toBeCloseTo(0.02, 5)
    expect(cost.withheld).toBe(0)
  })
})
