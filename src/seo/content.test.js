import { describe, expect, it } from 'vitest'
import { BASE, buildExamples } from './examples'
import { CONTENT, brl, exampleVars, fill, pageContent } from './content'
import { SEO_PAGES, BASE_PATH, NOT_FOUND_PAGE } from './pages'
import { renderArticle } from './render'
import { curveWeightAt, curvePresets } from '../engine/math'

const ex = buildExamples()
const i = BASE.rate
const n = BASE.months
const PV = BASE.property - BASE.down
const pmt = (pv, rate, months) => pv * rate / (1 - (1 + rate) ** -months)
const cents = value => Math.round(value * 100) / 100

describe('engine examples match the closed-form formulas', () => {
  it('Price: fixed installment PMT = PV·i/(1−(1+i)^−n)', () => {
    expect(PV).toBe(240000)
    expect(ex.price.first).toBe(cents(pmt(PV, i, n)))
    expect(ex.price.first).toBe(7971.43)
    expect(ex.price.firstInterest).toBe(PV * i)
    expect(ex.price.firstAmortization).toBe(cents(ex.price.first - PV * i))
    expect(ex.price.totalInterest).toBeCloseTo(pmt(PV, i, n) * n - PV, 1)
  })

  it('SAC: constant amortization, interest i·PV·(n+1)/2', () => {
    expect(ex.sac.firstAmortization).toBe(cents(PV / n))
    expect(ex.sac.first).toBe(cents(PV / n + PV * i))
    expect(ex.sac.paymentAt(2)).toBeCloseTo(PV / n + (PV - PV / n) * i, 1)
    // Amortização arredondada a centavos (6.666,67); a última fecha o saldo: (PV − 35 × 6.666,67) × (1 + i).
    expect(ex.sac.last).toBe(cents((PV - (n - 1) * cents(PV / n)) * (1 + i)))
    expect(ex.sac.totalInterest).toBeCloseTo(i * PV * (n + 1) / 2, 1)
  })

  it('Curve: installments follow the curve weights and repay PV at the contract rate', () => {
    const rows = ex.curve.paymentAt
    let presentValue = 0
    for (let month = 1; month <= n; month++) presentValue += rows(month) / (1 + i) ** month
    expect(presentValue).toBeCloseTo(PV, 0)
    const ratio = curveWeightAt(1, curvePresets.linear) / curveWeightAt(0, curvePresets.linear)
    expect(ex.curve.last / ex.curve.first).toBeCloseTo(ratio, 2)
    expect(ex.curve.totalInterest).toBeGreaterThan(ex.price.totalInterest)
  })

  it('Balloons every 12 months lower the installment and the interest', () => {
    expect(ex.balloons.paymentAt(13)).toBeLessThan(ex.price.first)
    expect(ex.balloons.paymentAt(25)).toBeLessThan(ex.balloons.paymentAt(13))
    // Saldo após o mês 12 (Price) menos o balão, reparcelado em 24 meses.
    const balance12 = PV * (1 + i) ** 12 - pmt(PV, i, n) * (((1 + i) ** 12 - 1) / i)
    expect(ex.balloons.paymentAt(13)).toBeCloseTo(pmt(balance12 - 20000, i, 24), 0)
    expect(ex.balloons.totalInterest).toBeLessThan(ex.price.totalInterest)
  })

  it('Extra payments with "reduce term" end the contract earlier', () => {
    expect(ex.amortize.effectiveMonths).toBe(34)
    expect(ex.wealth.interestSaved).toBeCloseTo(ex.price.totalInterest - ex.amortize.totalInterest, 2)
  })

  it('Inverse: PV = PMT·(1−(1+i)^−n)/i', () => {
    // O motor busca o maior valor em centavos cuja parcela arredondada não passa de R$ 8.000.
    const exact = 8000 * (1 - (1 + i) ** -n) / i
    expect(ex.inverse.principal).toBeLessThanOrEqual(exact)
    expect(exact - ex.inverse.principal).toBeLessThan(0.5)
    expect(cents(pmt(ex.inverse.principal, i, n))).toBeLessThanOrEqual(8000)
    expect(ex.inverse.property).toBeCloseTo(ex.inverse.principal + BASE.down, 2)
  })

  it('Rate finder: the found rate discounts the installments back to the cash price', () => {
    const r = ex.rate.monthlyRate
    expect(pmt(1000, r, 12)).toBeCloseTo(99.9, 6)
    expect(ex.rate.annualRate).toBeCloseTo((1 + r) ** 12 - 1, 10)
    expect(ex.rate.totalInterest).toBeCloseTo(99.9 * 12 - 1000, 6)
  })

  it('Refinance: first installments are the Price PMTs of each rate', () => {
    expect(ex.refinance.currentFirst).toBe(cents(pmt(200000, 0.01, 120)))
    expect(ex.refinance.newFirst).toBe(cents(pmt(200000, 0.008, 120)))
    expect(ex.refinance.savings).toBeGreaterThan(0)
  })

  it('Prepayment: each installment is paid at its present value', () => {
    for (const row of ex.prepayment.anticipated) {
      expect(row.presentValue).toBeCloseTo(row.nominal / (1 + i) ** (row.month - 12), 1)
    }
  })

  it('Collection: 2% fine on the overdue installments and simple daily mora', () => {
    const unpaid = ex.collection.unpaid
    expect(ex.collection.charges.fine).toBeCloseTo(0.02 * unpaid.reduce((s, row) => s + row.nominal, 0), 1)
    for (const row of unpaid) expect(row.mora).toBeCloseTo(row.nominal * 0.01 * row.daysLate / 30, 1)
    expect(ex.collection.demand).toBeCloseTo(ex.collection.balance - ex.collection.abated + ex.collection.charges.total, 1)
  })

  it('Rent vs buy: the buyer owns the appreciated property with the loan paid off', () => {
    expect(ex.rentVsBuy.balance).toBe(0)
    expect(ex.rentVsBuy.propertyValue).toBeCloseTo(300000 * 1.05 ** 3, 1)
  })
})

describe('page content', () => {
  const vars = exampleVars(ex)
  const slugs = new Set(SEO_PAGES.map(page => page.slug))

  it('has text for every public page and no unknown placeholders', () => {
    for (const page of SEO_PAGES) {
      expect(CONTENT[page.slug], page.slug).toBeTruthy()
      expect(() => pageContent(page.slug, vars), page.slug).not.toThrow()
    }
    expect(() => fill('{{nada}}', vars)).toThrow()
  })

  it('writes substantive text with FAQ and related pages that exist', () => {
    for (const page of SEO_PAGES) {
      const content = pageContent(page.slug, vars)
      const text = content.sections.map(s => s.html.replace(/<[^>]+>/g, ' ')).join(' ') + content.faq.map(f => f.q + ' ' + f.a).join(' ')
      expect(text.split(/\s+/).filter(Boolean).length, page.slug).toBeGreaterThan(200)
      expect(content.faq.length, page.slug).toBeGreaterThanOrEqual(2)
      for (const slug of content.related) {
        expect(slugs.has(slug), slug).toBe(true)
        expect(slug).not.toBe(page.slug)
      }
    }
  })

  it('links only to pages that exist', () => {
    for (const page of SEO_PAGES) {
      for (const section of pageContent(page.slug, vars).sections) {
        for (const [, href] of section.html.matchAll(/href="([^"]+)"/g)) {
          expect(href.startsWith(BASE_PATH), href).toBe(true)
          expect(slugs.has(href.slice(BASE_PATH.length).replace(/\/$/, '')), href).toBe(true)
        }
      }
    }
  })

  it('prints the engine numbers in the text', () => {
    const curve = pageContent('calculadora-curva-de-parcelas', vars)
    const html = curve.sections.map(s => s.html).join('')
    expect(html).toContain(brl(ex.curve.first))
    expect(html).toContain(brl(ex.curve.last))
    expect(brl(7971.43)).toBe('R$ 7.971,43')
    expect(pageContent('tabela-price', vars).faq[0].a).toContain('R$ 7.971,43')
  })

  it('renders breadcrumb, FAQ and the list of all calculators', () => {
    const page = SEO_PAGES.find(item => item.slug === 'tabela-sac')
    const html = renderArticle(page)
    expect(html).toContain('id="seo-article"')
    expect(html).toContain('aria-label="Trilha de navegação"')
    expect(html).toContain('Perguntas frequentes')
    for (const item of SEO_PAGES.filter(p => p !== page)) expect(html).toContain('href="' + BASE_PATH + (item.slug ? item.slug + '/' : '') + '"')
    expect(renderArticle(NOT_FOUND_PAGE)).not.toContain('Perguntas frequentes')
  })
})
