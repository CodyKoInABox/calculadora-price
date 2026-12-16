import { toMonthlyRate } from './appState'
import { parseIntegerInput } from './calcShared'
import { curvePresets, parseMoney, simulateFinancing } from './engine/math'
import { compareRentVsBuy } from './engine/rentVsBuy'
import { number } from './format'
import { moneyFromParam, moneyToParam } from './pageUrl'

/*
 * Página "Alugar ou comprar?" (#alugar-ou-comprar). Chaves na URL que não colidem com as do
 * simulador: vi valor do imóvel, en entrada, ci custos de compra, pz prazo, jr/pj juros e
 * período (am), si sistema, lu aluguel, rj reajuste do aluguel, vz valorização, rd rendimento
 * líquido, hz horizonte em anos, cm custos mensais de quem compra. Percentuais são % a.a.
 */
export const DEFAULT_RENT_BUY = {
  price: '500.000,00',
  down: '100.000,00',
  purchaseCosts: '20.000,00',
  months: '360',
  rate: '11',
  ratePeriod: 'aa',
  mode: 'price',
  rent: '2.000,00',
  rentAdjust: '4',
  appreciation: '4',
  investReturn: '8',
  horizonYears: '10',
  ownerCosts: ''
}

const PERCENT_FIELDS = { rentAdjust: 'rj', appreciation: 'vz', investReturn: 'rd' }
const percentText = raw => String(raw ?? '').replace(',', '.').replace(/[^0-9.-]/g, '')
const rateText = raw => {
  const value = Number(raw)
  return raw != null && raw !== '' && Number.isFinite(value) && value >= 0 ? String(value) : null
}
const wholeText = raw => (/^\d+$/.test(String(raw ?? '')) ? String(Number(raw)) : null)

export function decodeRentBuy(search) {
  const params = new URLSearchParams(search)
  if (!params.has('vi')) return { ...DEFAULT_RENT_BUY }
  const d = DEFAULT_RENT_BUY
  const state = {
    price: moneyFromParam(params.get('vi'), number.format),
    down: moneyFromParam(params.get('en'), number.format),
    purchaseCosts: moneyFromParam(params.get('ci'), number.format),
    months: wholeText(params.get('pz')) ?? d.months,
    rate: rateText(params.get('jr')) ?? d.rate,
    ratePeriod: params.get('pj') === 'am' ? 'am' : 'aa',
    mode: params.get('si') === 'sac' ? 'sac' : 'price',
    rent: moneyFromParam(params.get('lu'), number.format),
    horizonYears: wholeText(params.get('hz')) ?? d.horizonYears,
    ownerCosts: moneyFromParam(params.get('cm'), number.format)
  }
  for (const [field, key] of Object.entries(PERCENT_FIELDS)) {
    state[field] = params.has(key) ? percentText(params.get(key)) : d[field]
  }
  return { ...d, ...state }
}

export function encodeRentBuy(state) {
  const params = new URLSearchParams()
  const set = (key, value) => { if (value != null && value !== '') params.set(key, value) }
  params.set('vi', moneyToParam(parseMoney(state.price)) ?? '0')
  set('en', moneyToParam(parseMoney(state.down)))
  set('ci', moneyToParam(parseMoney(state.purchaseCosts)))
  set('pz', String(state.months))
  set('jr', String(state.rate))
  if (state.ratePeriod === 'am') params.set('pj', 'am')
  if (state.mode === 'sac') params.set('si', 'sac')
  params.set('lu', moneyToParam(parseMoney(state.rent)) ?? '0')
  for (const [field, key] of Object.entries(PERCENT_FIELDS)) params.set(key, percentText(state[field]))
  set('hz', String(state.horizonYears))
  set('cm', moneyToParam(parseMoney(state.ownerCosts)))
  return params
}

const annual = raw => {
  const text = percentText(raw)
  if (text === '') return 0
  const value = Number(text)
  return Number.isFinite(value) ? value / 100 : Number.NaN
}

export function solveRentBuy(state) {
  const price = parseMoney(state.price)
  const down = parseMoney(state.down)
  const years = parseIntegerInput(state.horizonYears)
  if (!Number.isInteger(years) || years < 1 || years > 50) return { error: 'O horizonte deve ter entre 1 e 50 anos.' }
  let schedule = []
  if (price > 0 && down < price) {
    const rate = toMonthlyRate(state.rate, state.ratePeriod)
    if (!Number.isFinite(rate)) return { error: 'Informe os juros do financiamento.' }
    const sim = simulateFinancing({
      property: price,
      down,
      months: parseIntegerInput(state.months),
      rate,
      mode: state.mode,
      balloons: new Map(),
      curveControls: [...curvePresets.linear]
    })
    if (sim.error) return { error: sim.error }
    schedule = sim.schedule
  }
  const result = compareRentVsBuy({
    propertyPrice: price,
    down,
    purchaseCosts: parseMoney(state.purchaseCosts),
    schedule,
    rent: parseMoney(state.rent),
    rentAdjustAnnual: annual(state.rentAdjust),
    appreciationAnnual: annual(state.appreciation),
    investReturnAnnual: annual(state.investReturn),
    horizonMonths: years * 12,
    ownerMonthlyCosts: parseMoney(state.ownerCosts)
  })
  if (result.error) return result
  return { ...result, firstPayment: schedule[0]?.payment ?? 0, financed: schedule.length > 0 }
}

/** Uma linha por ano (fim do ano), para a tabela "Ano a ano". */
export function yearlyRows(months) {
  return months.filter(row => row.month % 12 === 0).map(row => ({ ...row, year: row.month / 12 }))
}
