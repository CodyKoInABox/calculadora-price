import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { curvePresets, pricePayment, simulateFinancing } from './math'
import * as reference from './legacy/math.reference.js'

const cents = value => Math.round(value * 100)

function price(property, rate, months, extra = {}) {
  return simulateFinancing({
    property,
    down: 0,
    months,
    rate,
    mode: 'price',
    balloons: new Map(),
    curveControls: [...curvePresets.linear],
    extraEffect: 'payment',
    ...extra
  })
}

describe('Price: last installment stays close to the regular one', () => {
  // [principal, monthly rate, months, old last installment, regular installment]
  const cases = [
    [100_000, 0.01, 360, 1_036.78, 1_028.61],
    [100_000, 0.02, 480, 1_367.83, 2_000.15],
    [300_000, 0.015, 600, 6_305.25, 4_500.59],
    [100_000, 0.03, 600, 103_000, 3_000],
    [100_000, 0.021, 361, 2_046.55, 2_101.16]
  ]

  it.each(cases)(
    '%d at %d over %d months: last installment was %d, regular %d',
    (principal, rate, months, oldLast, regular) => {
      const before = reference.simulateFinancing({
        property: principal,
        down: 0,
        months,
        rate,
        mode: 'price',
        balloons: new Map(),
        curveControls: [...curvePresets.linear]
      })
      expect(before.schedule.at(-1).payment).toBe(oldLast)

      const r = price(principal, rate, months)
      const exact = pricePayment(principal, rate, months)
      expect(r.error).toBeUndefined()
      expect(r.schedule).toHaveLength(months)
      expect(r.schedule[0].payment).toBe(regular)
      expect(Math.abs(cents(r.schedule.at(-1).payment) - cents(regular))).toBeLessThanOrEqual(2)
      expect(Math.abs(r.schedule.at(-1).payment - exact)).toBeLessThanOrEqual(0.02 + 1e-9)
      expect(r.schedule.at(-1).balance).toBe(0)
      // Total paid stays within a few cents per installment of n * PMT.
      expect(Math.abs(r.totalRegular - months * exact)).toBeLessThanOrEqual(months * 0.02)
    }
  )

  it('every installment is within two cents of PMT = PV*i/(1-(1+i)^-n), up to 600 months', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 100_000, max: 500_000_000 }),
        fc.integer({ min: 0, max: 80_000 }),
        fc.integer({ min: 0, max: 90 }),
        fc.integer({ min: 1, max: 600 }),
        (principalCents, rateHundredthsBp, downPct, months) => {
          const principal = principalCents / 100
          const rate = rateHundredthsBp / 1_000_000
          const down = Math.floor(principal * downPct) / 100
          const r = price(principal, rate, months, { down })
          expect(r.error).toBeUndefined()
          expect(r.schedule).toHaveLength(months)
          expect(r.schedule.at(-1).balance).toBe(0)

          const exact = pricePayment(r.principal, rate, months)
          for (const row of r.schedule) {
            expect(Math.abs(row.payment - exact)).toBeLessThanOrEqual(0.02 + 1e-9)
            expect(row.balance).toBeGreaterThanOrEqual(0)
          }
          const regular = r.schedule.slice(0, -1)
          const last = r.schedule.at(-1).payment
          if (regular.length) {
            expect(Math.abs(cents(last) - cents(regular[0].payment))).toBeLessThanOrEqual(3)
          }
          const amortized = r.schedule.reduce((sum, row) => sum + row.amortization, 0)
          expect(amortized).toBeCloseTo(r.principal, 2)
        }
      ),
      { numRuns: 300 }
    )
  })

  it('handles i = 0 and n = 1', () => {
    const zero = price(50_000, 0, 120)
    expect(zero.schedule.at(-1).balance).toBe(0)
    expect(zero.totalRegular).toBeCloseTo(50_000, 2)
    for (const row of zero.schedule) {
      expect(Math.abs(row.payment - 50_000 / 120)).toBeLessThanOrEqual(0.01 + 1e-9)
    }

    const single = price(100_000, 0.01, 1)
    expect(single.schedule).toHaveLength(1)
    expect(single.schedule[0].payment).toBe(101_000)
    expect(single.schedule[0].balance).toBe(0)
  })

  it('recalculates Price after a balloon and keeps the new last installment close to the new installment', () => {
    const r = price(100_000, 0.02, 480, {
      balloons: new Map([[100, 20_000], [240, 30_000]]),
      extraEffect: 'payment'
    })
    expect(r.error).toBeUndefined()
    expect(r.schedule).toHaveLength(480)
    expect(r.schedule.at(-1).balance).toBe(0)
    const recast = r.schedule[240].payment
    expect(Math.abs(cents(r.schedule.at(-1).payment) - cents(recast))).toBeLessThanOrEqual(2)
    const amortized = r.schedule.reduce((sum, row) => sum + row.amortization, 0)
    expect(amortized).toBeCloseTo(r.principal, 2)
  })

  it('keeps the installment when a balloon reduces the term', () => {
    const r = price(100_000, 0.02, 480, {
      balloons: new Map([[100, 20_000]]),
      extraEffect: 'term'
    })
    expect(r.error).toBeUndefined()
    expect(r.effectiveMonths).toBeLessThan(480)
    expect(r.schedule.at(-1).balance).toBe(0)
    for (const row of r.schedule.slice(0, -1)) {
      expect(Math.abs(row.payment - 2_000.15)).toBeLessThanOrEqual(0.02 + 1e-9)
    }
  })

  it('does not change SAC', () => {
    for (const months of [12, 360, 600]) {
      const input = {
        property: 100_000,
        down: 0,
        months,
        rate: 0.02,
        mode: 'sac',
        balloons: new Map(),
        curveControls: [...curvePresets.linear]
      }
      expect(simulateFinancing(input)).toEqual(reference.simulateFinancing(input))
    }
  })
})
