import { toMonthlyRate } from './appState'
import { parseIntegerInput } from './calcShared'
import { annualToMonthly, parseMoney } from './engine/math'
import { compareRefinance } from './engine/refinance'
import { number } from './format'
import { moneyFromParam, moneyToParam } from './pageUrl'

/*
 * Página "Portabilidade ou refinanciamento" (#portabilidade). Chaves próprias na URL, que não
 * colidem com as do simulador: sd saldo; ja/pa/na/sa juros, período (am), prazo e sistema
 * atuais; jn/pn/nn/sn os da proposta; cv e cf custos à vista e financiados; cor correção
 * (% a.a.); dr rendimento do seu dinheiro (% a.a.) para o valor presente.
 */
export const DEFAULT_REFINANCE = {
  balance: '200.000,00',
  currentRate: '12',
  currentPeriod: 'aa',
  currentMonths: '300',
  currentMode: 'price',
  newRate: '10',
  newPeriod: 'aa',
  newMonths: '300',
  newMode: 'price',
  upfront: '3.000,00',
  financed: '',
  correction: '',
  discount: ''
}

const rateText = raw => {
  const value = Number(raw)
  return raw != null && raw !== '' && Number.isFinite(value) && value >= 0 ? String(value) : null
}
const monthsText = raw => (/^\d+$/.test(String(raw ?? '')) ? String(Number(raw)) : null)
const percentField = raw => String(raw ?? '').replace(',', '.').replace(/[^0-9.]/g, '')

export function decodeRefinance(search) {
  const params = new URLSearchParams(search)
  if (!params.has('sd')) return { ...DEFAULT_REFINANCE }
  const d = DEFAULT_REFINANCE
  return {
    balance: moneyFromParam(params.get('sd'), number.format),
    currentRate: rateText(params.get('ja')) ?? d.currentRate,
    currentPeriod: params.get('pa') === 'am' ? 'am' : 'aa',
    currentMonths: monthsText(params.get('na')) ?? d.currentMonths,
    currentMode: params.get('sa') === 'sac' ? 'sac' : 'price',
    newRate: rateText(params.get('jn')) ?? d.newRate,
    newPeriod: params.get('pn') === 'am' ? 'am' : 'aa',
    newMonths: monthsText(params.get('nn')) ?? d.newMonths,
    newMode: params.get('sn') === 'sac' ? 'sac' : 'price',
    upfront: moneyFromParam(params.get('cv'), number.format),
    financed: moneyFromParam(params.get('cf'), number.format),
    correction: percentField(params.get('cor')),
    discount: percentField(params.get('dr'))
  }
}

export function encodeRefinance(state) {
  const params = new URLSearchParams()
  const set = (key, value) => { if (value != null && value !== '') params.set(key, value) }
  params.set('sd', moneyToParam(parseMoney(state.balance)) ?? '0')
  set('ja', String(state.currentRate))
  if (state.currentPeriod === 'am') params.set('pa', 'am')
  set('na', String(state.currentMonths))
  if (state.currentMode === 'sac') params.set('sa', 'sac')
  set('jn', String(state.newRate))
  if (state.newPeriod === 'am') params.set('pn', 'am')
  set('nn', String(state.newMonths))
  if (state.newMode === 'sac') params.set('sn', 'sac')
  set('cv', moneyToParam(parseMoney(state.upfront)))
  set('cf', moneyToParam(parseMoney(state.financed)))
  set('cor', percentField(state.correction))
  set('dr', percentField(state.discount))
  return params
}

const annualPercent = raw => {
  const value = Number(percentField(raw))
  return percentField(raw) === '' ? 0 : value / 100
}

export function solveRefinance(state) {
  const currentRate = toMonthlyRate(state.currentRate, state.currentPeriod)
  const newRate = toMonthlyRate(state.newRate, state.newPeriod)
  if (!Number.isFinite(currentRate)) return { error: 'Informe os juros do contrato atual.' }
  if (!Number.isFinite(newRate)) return { error: 'Informe os juros da proposta.' }
  const correction = annualPercent(state.correction)
  const discount = annualPercent(state.discount)
  if (!Number.isFinite(correction) || !Number.isFinite(discount)) return { error: 'Revise as taxas em "Mais opções".' }
  return compareRefinance({
    balance: parseMoney(state.balance),
    currentRate,
    currentMonths: parseIntegerInput(state.currentMonths),
    currentMode: state.currentMode,
    newRate,
    newMonths: parseIntegerInput(state.newMonths),
    newMode: state.newMode,
    upfrontCosts: parseMoney(state.upfront),
    financedCosts: parseMoney(state.financed),
    correctionRate: correction > 0 ? annualToMonthly(correction) : 0,
    discountRate: discount > 0 ? annualToMonthly(discount) : 0
  })
}
