import { simulateFinancing } from './engine/math'
import { computeIof, DEFAULT_IOF_RATES, grossUpFinanced } from './engine/iof'

export const DEFAULT_IOF_INPUTS = { iofDaily: '0,0082', iofFixed: '0,38' }

const percent = (raw, fallback) => {
  const text = String(raw ?? '').trim()
  const parsed = Number((text || fallback).replace(',', '.'))
  return Number.isFinite(parsed) && parsed >= 0 ? parsed / 100 : Number.NaN
}

/**
 * Lê as opções de IOF e financiamento dos custos do formulário.
 * iof = '1' liga o IOF (alíquotas em %: diária e fixa); financeCharges = '1' financia tarifas e IOF.
 */
export function parseChargeInputs(costInputs = {}) {
  const enabled = costInputs.iof === '1'
  const rates = enabled
    ? {
        ...DEFAULT_IOF_RATES,
        dailyRate: percent(costInputs.iofDaily, DEFAULT_IOF_INPUTS.iofDaily),
        fixedRate: percent(costInputs.iofFixed, DEFAULT_IOF_INPUTS.iofFixed)
      }
    : null
  return { iof: rates, finance: costInputs.financeCharges === '1' }
}

/**
 * Simula com IOF e, se pedido, com tarifas e IOF dentro do financiamento.
 * - IOF à parte: calculado sobre a tabela e pago no ato (entra no CET como tarifa inicial).
 * - Financiado: o principal sobe para P = líquido + tarifas + IOF(P) (grossUpFinanced) e a tabela é
 *   refeita sobre P. O valor do bem e a entrada não mudam.
 * O resultado ganha `charges`: { iof, iofDetail, financed, upfrontIof }.
 *
 * @param {object} input entrada de simulateFinancing
 * @param {{ iof?: object|null, finance?: boolean, fees?: number }} options
 */
export function simulateWithCharges(input, { iof = null, finance = false, fees = 0 } = {}) {
  const base = simulateFinancing(input)
  if (base.error) return base
  const financedFees = finance ? Math.max(0, fees) : 0
  if (!iof && financedFees === 0) return base

  const iofOf = out => (iof ? computeIof({ principal: out.principal, schedule: out.schedule, rates: iof }) : null)
  if (!finance) {
    const detail = iofOf(base)
    if (detail?.error) return { error: detail.error }
    return { ...base, charges: { iof: detail.total, iofDetail: detail, financed: 0, upfrontIof: detail.total } }
  }

  const runFor = principal => simulateFinancing({ ...input, property: input.down + principal })
  const gross = grossUpFinanced({
    net: base.principal,
    financedFees,
    financeIof: Boolean(iof),
    iofFor: principal => {
      if (!iof) return 0
      const out = runFor(principal)
      if (out.error) return Number.NaN
      const detail = iofOf(out)
      return detail.error ? Number.NaN : detail.total
    }
  })
  if (gross.error) return { error: gross.error }
  const out = runFor(gross.principal)
  if (out.error) return out
  const detail = iofOf(out)
  return {
    ...out,
    property: input.property,
    charges: { iof: detail?.total ?? 0, iofDetail: detail, financed: gross.withheld, upfrontIof: 0 }
  }
}

/** IOF pago à parte para resultados que não passaram por simulateWithCharges (cálculo inverso, A vs B). */
export function withUpfrontIof(out, iof) {
  if (!iof || out.error || out.charges) return out
  const detail = computeIof({ principal: out.principal, schedule: out.schedule, rates: iof })
  if (detail.error) return out
  return { ...out, charges: { iof: detail.total, iofDetail: detail, financed: 0, upfrontIof: detail.total } }
}
