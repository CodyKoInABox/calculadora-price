import { number } from './format'
import { moneyFromParam, moneyToParam } from './pageUrl'
import { parseMoney } from './engine/math'
import { findRateFromPayment } from './engine/rateFinder'

export const DEFAULT_RATE_FINDER = {
  cashPrice: '3.000,00',
  downPayment: '',
  installments: '12',
  payment: '299,90',
  firstAtStart: false,
  fees: ''
}

/** Lê o estado da página "Descobrir a taxa" da URL (?preco=&entrada=&parcelas=&parcela=&ato=1&tarifas=). */
export function decodeRateFinder(search) {
  const params = new URLSearchParams(search)
  if (!params.has('preco') && !params.has('parcela')) return { ...DEFAULT_RATE_FINDER }
  const installments = Number(params.get('parcelas'))
  return {
    cashPrice: moneyFromParam(params.get('preco'), number.format),
    downPayment: moneyFromParam(params.get('entrada'), number.format),
    installments: Number.isInteger(installments) && installments > 0 ? String(installments) : DEFAULT_RATE_FINDER.installments,
    payment: moneyFromParam(params.get('parcela'), number.format),
    firstAtStart: params.get('ato') === '1',
    fees: moneyFromParam(params.get('tarifas'), number.format)
  }
}

export function encodeRateFinder(state) {
  const params = new URLSearchParams()
  const set = (key, value) => { if (value != null) params.set(key, value) }
  set('preco', moneyToParam(parseMoney(state.cashPrice)))
  set('entrada', moneyToParam(parseMoney(state.downPayment)))
  set('parcelas', String(state.installments || ''))
  set('parcela', moneyToParam(parseMoney(state.payment)))
  if (state.firstAtStart) params.set('ato', '1')
  set('tarifas', moneyToParam(parseMoney(state.fees)))
  return params
}

export function solveRateFinder(state) {
  return findRateFromPayment({
    cashPrice: parseMoney(state.cashPrice),
    downPayment: parseMoney(state.downPayment),
    installments: Number(state.installments),
    payment: parseMoney(state.payment),
    firstAtStart: Boolean(state.firstAtStart),
    upfrontFees: parseMoney(state.fees)
  })
}

/**
 * Link do simulador com a taxa encontrada: valor do bem = preço à vista, a entrada (mais a
 * primeira parcela, quando paga no ato), o prazo restante e a taxa mensal em %.
 */
export function simulatorParamsFor(state, result) {
  const params = new URLSearchParams()
  const price = parseMoney(state.cashPrice)
  const payment = parseMoney(state.payment)
  const installments = Number(state.installments)
  const down = parseMoney(state.downPayment) + (state.firstAtStart ? payment : 0)
  const months = state.firstAtStart ? installments - 1 : installments
  params.set('pv', moneyToParam(price) ?? '0')
  params.set('dp', moneyToParam(down) ?? '0')
  params.set('n', String(Math.max(1, months)))
  params.set('i', String(Math.round(result.monthlyRate * 100 * 1e4) / 1e4))
  return params
}
