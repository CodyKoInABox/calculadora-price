import { DEFAULT_FINANCING } from './calcShared'
import { addMonths, parseIsoDate } from './engine/dates'
import { curvePresets, parseMoney } from './engine/math'
import { number } from './format'
import { moneyFromParam, moneyToParam } from './pageUrl'
import { validCurveControls } from './urlState'

/**
 * Contrato das páginas Antecipação e Cobrança na URL. Usa as mesmas chaves do simulador
 * (pv, dp, n, i, rp, m, p, c), então voltar ao simulador mantém o financiamento, mais d1
 * para a data exata da 1ª parcela.
 */
const SYSTEMS = new Set(['price', 'sac', 'growing'])
const PRESETS = new Set(Object.keys(curvePresets))
const MAX_MONTHS = 600

const zeroOrMoney = value => moneyToParam(value) ?? '0'

export function encodeFinancing(fin, params = new URLSearchParams()) {
  params.set('pv', zeroOrMoney(parseMoney(fin.propertyValue)))
  params.set('dp', zeroOrMoney(parseMoney(fin.downPayment)))
  params.set('n', String(fin.months ?? ''))
  params.set('i', String(fin.interest ?? '').replace(',', '.'))
  if (fin.ratePeriod === 'aa') params.set('rp', 'aa')
  if (fin.system !== 'price' && SYSTEMS.has(fin.system)) params.set('m', fin.system)
  if (fin.firstDue) params.set('d1', fin.firstDue)
  if (fin.system === 'growing') {
    const preset = fin.activePreset
    if (PRESETS.has(preset) && fin.curveControls.every((v, k) => Number(v) === curvePresets[preset][k])) {
      if (preset !== 'linear') params.set('p', preset)
    } else if (validCurveControls(fin.curveControls)) {
      params.set('c', fin.curveControls.map(v => String(Math.round(Number(v) * 1000) / 1000)).join(','))
    }
  }
  return params
}

/** Contrato lido da URL; sem pv na URL, o exemplo padrão. Valores inválidos ficam com o padrão. */
export function decodeFinancing(params) {
  if (!params.has('pv')) return { ...DEFAULT_FINANCING, curveControls: [...DEFAULT_FINANCING.curveControls] }
  const months = Number(params.get('n'))
  const interest = Number(params.get('i'))
  const system = params.get('m')
  const firstDue = params.get('d1')
  const fin = {
    ...DEFAULT_FINANCING,
    propertyValue: moneyFromParam(params.get('pv'), number.format) || '0,00',
    downPayment: moneyFromParam(params.get('dp'), number.format),
    months: Number.isInteger(months) && months >= 1 && months <= MAX_MONTHS ? months : DEFAULT_FINANCING.months,
    interest: params.get('i') !== '' && Number.isFinite(interest) && interest >= 0 ? String(interest) : DEFAULT_FINANCING.interest,
    ratePeriod: params.get('rp') === 'aa' ? 'aa' : 'am',
    system: SYSTEMS.has(system) ? system : 'price',
    firstDue: parseIsoDate(firstDue) ? firstDue : DEFAULT_FINANCING.firstDue,
    activePreset: 'linear',
    curveControls: [...curvePresets.linear]
  }
  const preset = params.get('p')
  const curve = (params.get('c') || '').split(',').map(Number)
  if (validCurveControls(curve)) {
    fin.activePreset = 'custom'
    fin.curveControls = curve
  } else if (PRESETS.has(preset)) {
    fin.activePreset = preset
    fin.curveControls = [...curvePresets[preset]]
  }
  return fin
}

/**
 * Contrato a partir do estado do simulador. O simulador guarda só o mês da 1ª parcela;
 * o vencimento fica no dia 10, que a pessoa pode ajustar na página.
 */
export function financingFromSimulator(state) {
  const ym = state.startMonth
  const firstDue = ym ? ym.year + '-' + String(ym.month).padStart(2, '0') + '-10' : DEFAULT_FINANCING.firstDue
  const system = SYSTEMS.has(state.mode) ? state.mode : 'price'
  return {
    propertyValue: state.propertyValue,
    downPayment: state.downPayment,
    months: Number(state.months),
    interest: String(state.interest),
    ratePeriod: state.ratePeriod === 'aa' ? 'aa' : 'am',
    system,
    firstDue,
    activePreset: system === 'growing' ? state.activePreset : 'linear',
    curveControls: system === 'growing' ? [...state.curveControls] : [...curvePresets.linear]
  }
}

/** Lista de meses "3,4,5" da URL; ignora o que não for inteiro entre 1 e o prazo. */
export function decodeMonthList(raw, months) {
  if (raw == null) return null
  const list = String(raw).split(',').map(Number).filter(m => Number.isInteger(m) && m >= 1 && m <= months)
  return [...new Set(list)].sort((a, b) => a - b)
}

export function encodeMonthList(list) {
  return [...list].sort((a, b) => a - b).join(',')
}

export const isIsoDate = value => Boolean(parseIsoDate(value))
export { addMonths }
