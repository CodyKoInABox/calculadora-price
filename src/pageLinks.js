import { DEFAULT_COLLECTION_RULES } from './engine/collection'
import { fromDayNumber, toDayNumber } from './engine/dates'
import { parseMoney } from './engine/math'
import { number } from './format'
import {
  addMonths,
  decodeFinancing,
  decodeMonthList,
  encodeFinancing,
  encodeMonthList,
  financingFromSimulator,
  isIsoDate
} from './financingUrl'
import { moneyFromParam, moneyToParam } from './pageUrl'

/*
 * Estado das páginas Antecipação (#antecipacao) e Cobrança (#cobranca) na URL, e os links
 * que o simulador usa para abrir essas páginas com o financiamento que está na tela.
 * Datas que faltam na URL são contadas a partir da 1ª parcela, como no exemplo padrão.
 */

const toParams = search => (search instanceof URLSearchParams ? search : new URLSearchParams(search))
const percentText = raw => String(raw ?? '').replace(/[^0-9.,]/g, '')
const wholeText = (raw, fallback) => (/^\d+$/.test(String(raw ?? '')) ? String(raw) : fallback)

const DEFAULT_AMOUNT = '10.000,00'

/** Data padrão da antecipação: 3 meses após a 1ª parcela (sem passar do prazo). */
export function defaultPrepaymentDate(fin) {
  const months = Number(fin.months)
  const ahead = Number.isInteger(months) && months > 1 ? Math.min(3, months - 1) : 0
  return addMonths(fin.firstDue, ahead) ?? fin.firstDue
}

export function decodePrepayment(search) {
  const params = toParams(search)
  const fin = decodeFinancing(params)
  const dt = params.get('dt')
  return {
    fin,
    dateIso: isIsoDate(dt) ? dt : defaultPrepaymentDate(fin),
    mode: params.get('modo') === 'valor' ? 'valor' : 'parcelas',
    marked: decodeMonthList(params.get('marc'), fin.months) ?? [],
    amount: params.has('valor') ? moneyFromParam(params.get('valor'), number.format) : DEFAULT_AMOUNT,
    effect: params.get('ef') === 'parcela' ? 'parcela' : 'prazo',
    proRata: params.get('pr') === 'parcelas' ? 'parcelas' : 'dias'
  }
}

export function encodePrepayment(state) {
  const params = encodeFinancing(state.fin)
  if (state.dateIso) params.set('dt', state.dateIso)
  if (state.mode === 'valor') {
    params.set('modo', 'valor')
    params.set('valor', moneyToParam(parseMoney(state.amount)) ?? '0')
  } else if (state.marked.length) {
    params.set('marc', encodeMonthList(state.marked))
  }
  if (state.effect === 'parcela') params.set('ef', 'parcela')
  if (state.proRata === 'parcelas') params.set('pr', 'parcelas')
  return params
}

const DEFAULT_UNPAID = [3, 4, 5]

/** Datas padrão da cobrança: aviso 4 meses após a 1ª parcela e cálculo 15 dias depois. */
export function defaultCollectionDates(fin) {
  const notice = addMonths(fin.firstDue, 4) ?? fin.firstDue
  return { noticeDate: notice, calcDate: fromDayNumber(toDayNumber(notice) + 15) }
}

export function decodeCollection(search) {
  const params = toParams(search)
  const fin = decodeFinancing(params)
  const dates = defaultCollectionDates(fin)
  const dc = params.get('dc')
  const dn = params.get('dn')
  return {
    fin,
    calcDate: isIsoDate(dc) ? dc : dates.calcDate,
    noticeDate: params.has('dn') ? (isIsoDate(dn) ? dn : '') : dates.noticeDate,
    finePct: percentText(params.get('multa')),
    moraPct: percentText(params.get('mora')),
    unpaid: decodeMonthList(params.get('atr'), fin.months) ?? [...DEFAULT_UNPAID],
    proRata: params.get('pr') === 'parcelas' ? 'parcelas' : 'dias',
    minOverdue: wholeText(params.get('min'), String(DEFAULT_COLLECTION_RULES.minOverdue)),
    noticeRule: wholeText(params.get('aviso'), String(DEFAULT_COLLECTION_RULES.noticeDays)),
    moraDays: wholeText(params.get('dm'), String(DEFAULT_COLLECTION_RULES.moraDaysPerMonth))
  }
}

export function encodeCollection(state) {
  const params = encodeFinancing(state.fin)
  if (state.calcDate) params.set('dc', state.calcDate)
  params.set('dn', state.noticeDate || '')
  if (percentText(state.finePct)) params.set('multa', percentText(state.finePct))
  if (percentText(state.moraPct)) params.set('mora', percentText(state.moraPct))
  params.set('atr', encodeMonthList(state.unpaid))
  if (state.proRata === 'parcelas') params.set('pr', 'parcelas')
  if (String(state.minOverdue) !== String(DEFAULT_COLLECTION_RULES.minOverdue)) params.set('min', String(state.minOverdue))
  if (String(state.noticeRule) !== String(DEFAULT_COLLECTION_RULES.noticeDays)) params.set('aviso', String(state.noticeRule))
  if (String(state.moraDays) !== String(DEFAULT_COLLECTION_RULES.moraDaysPerMonth)) params.set('dm', String(state.moraDays))
  return params
}

/** Simulações do simulador que as páginas sabem refazer: Price, SAC ou curva, sem SACRE nem correção. */
export function canLinkSimulation(state) {
  if (!['price', 'sac', 'growing'].includes(state.mode)) return false
  if (state.direction === 'inverse' || state.sacre) return false
  if (state.advanced?.indexOn) return false
  return !(Number(String(state.trRate ?? '').replace(',', '.')) > 0)
}

/** Query de #antecipacao ou #cobranca com o financiamento do simulador. */
export function pageParamsFromSimulator(state) {
  return encodeFinancing(financingFromSimulator(state))
}
