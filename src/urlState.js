import { CURVE_MAX, CURVE_MIN, curvePresets, parseMoney } from './engine/math'
import { currentYearMonth, number, parseYearMonthInput, yearMonthInputValue } from './format'
import { DEFAULT_DOWN, DEFAULT_INTEREST, DEFAULT_MAX_PAYMENT, DEFAULT_MONTHS, DEFAULT_PROPERTY, SCENARIO_B_DEFAULTS } from './defaults'
import { EMPTY_COST_INPUTS, parseCostInputs } from './engine/costs'
import { parseTrInput } from './engine/sacre'

const MODES = new Set(['price', 'sac', 'growing', 'compare', 'ab'])
const RATE_PERIODS = new Set(['am', 'aa'])
const DIRECTIONS = new Set(['forward', 'inverse'])
const SOLVE_FOR = new Set(['principal', 'down'])
const EXTRA_EFFECTS = new Set(['payment', 'term'])
const RECURRENCES = new Set(['once', 'monthly', 'yearly', 'every'])
const PRESETS = new Set(Object.keys(curvePresets))
const MAX_MONTHS = 600
const MAX_RECURRENCE_MONTHS = 120

const DEFAULTS = {
  propertyValue: DEFAULT_PROPERTY,
  downPayment: DEFAULT_DOWN,
  months: DEFAULT_MONTHS,
  interest: DEFAULT_INTEREST,
  ratePeriod: 'am',
  mode: 'price',
  direction: 'forward',
  solveFor: 'principal',
  maxPayment: DEFAULT_MAX_PAYMENT,
  extraEffect: 'payment',
  balloonEnabled: false,
  activePreset: 'linear',
  curveControls: [...curvePresets.linear]
}

function moneyParam(value) {
  const n = typeof value === 'number' ? value : parseMoney(value)
  if (!Number.isFinite(n) || n < 0) return null
  // Avoid scientific notation; trim trailing zeros after decimal for integers
  if (Number.isInteger(n)) return String(n)
  return String(Math.round(n * 100) / 100)
}

function formatMoney(n) {
  return number.format(Math.max(0, Number(n) || 0))
}

function parseNum(raw) {
  if (raw == null || raw === '') return null
  const n = Number(String(raw).replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

function parseBoundedInt(raw, min, max) {
  const n = parseNum(raw)
  if (!Number.isInteger(n) || n < min || n > max) return null
  return n
}

/** Encode balloon rows → `once:6:10000|every:12:6:5000` */
export function encodeExtras(extras, maxMonth = MAX_MONTHS) {
  if (!extras?.length) return ''
  const horizon = parseBoundedInt(maxMonth, 1, MAX_MONTHS) ?? MAX_MONTHS
  return extras.flatMap(b => {
    if (!b || typeof b !== 'object') return []
    const rec = b.recurrence || 'once'
    if (!RECURRENCES.has(rec)) return []
    const month = parseBoundedInt(b.month, 1, horizon)
    if (month == null) return []
    const amount = moneyParam(b.amount) ?? '0'
    if (rec === 'every') {
      const everyN = parseBoundedInt(b.everyN, 2, MAX_RECURRENCE_MONTHS)
      return everyN == null ? [] : [`every:${month}:${everyN}:${amount}`]
    }
    return [`${rec}:${month}:${amount}`]
  }).join('|')
}

/** Decode `ex` param → balloon rows (no ids; amounts as formatted money strings). */
export function decodeExtras(raw, maxMonth = MAX_MONTHS) {
  if (!raw || typeof raw !== 'string') return []
  const horizon = parseBoundedInt(maxMonth, 1, MAX_MONTHS) ?? MAX_MONTHS
  const out = []
  for (const part of raw.split('|')) {
    const bits = part.split(':').filter(Boolean)
    if (bits.length < 3) continue
    const rec = bits[0]
    if (!RECURRENCES.has(rec)) continue

    if (rec === 'every') {
      if (bits.length < 4) continue
      const month = parseBoundedInt(bits[1], 1, horizon)
      const everyN = parseBoundedInt(bits[2], 2, MAX_RECURRENCE_MONTHS)
      const amount = parseNum(bits[3])
      if (month == null || everyN == null || amount == null || amount < 0) continue
      out.push({ recurrence: 'every', month, everyN, amount: formatMoney(amount) })
      continue
    }

    const month = parseBoundedInt(bits[1], 1, horizon)
    const amount = parseNum(bits[2])
    if (month == null || amount == null || amount < 0) continue
    out.push({
      recurrence: rec,
      month,
      everyN: 6,
      amount: formatMoney(amount)
    })
  }
  return out
}

function curvesEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false
  return a.every((v, i) => Math.abs(v - b[i]) < 1e-9)
}

export function validCurveControls(controls) {
  return (
    Array.isArray(controls) &&
    controls.length === 6 &&
    controls.every(
      value => Number.isFinite(Number(value)) && Number(value) >= CURVE_MIN && Number(value) <= CURVE_MAX
    )
  )
}

function encodeScenario(prefix, scenario, params) {
  const dp = parseMoney(scenario.downPayment)
  const months = parseBoundedInt(scenario.months, 1, MAX_MONTHS) ?? DEFAULTS.months
  const interest = Math.max(0, Number(scenario.interest) || 0)
  const rp = scenario.ratePeriod === 'aa' ? 'aa' : 'am'
  const ee = scenario.extraEffect === 'term' ? 'term' : 'payment'

  if (dp !== DEFAULTS.downPayment) params.set(`${prefix}dp`, moneyParam(dp))
  if (months !== DEFAULTS.months) params.set(`${prefix}n`, String(months))
  if (interest !== DEFAULTS.interest) params.set(`${prefix}i`, String(interest))
  if (rp !== 'am') params.set(`${prefix}rp`, rp)
  if (ee !== 'payment') params.set(`${prefix}ee`, ee)
  if (scenario.balloonEnabled) {
    params.set(`${prefix}be`, '1')
    const ex = encodeExtras(scenario.balloons, months)
    if (ex) params.set(`${prefix}ex`, ex)
  }
  if (scenario.system === 'sac') params.set(`${prefix}s`, 'sac')
  encodeCosts(scenario.costInputs, params, prefix)
}

function encodeStartMonth(state, params) {
  const ym = state.startMonth
  if (!ym) return
  const parsed = parseYearMonthInput(yearMonthInputValue(ym))
  if (!parsed) return
  const now = currentYearMonth()
  if (parsed.year === now.year && parsed.month === now.month) return
  params.set('sm', yearMonthInputValue(parsed))
}

function decodeScenario(prefix, params, fallback) {
  const base = { ...fallback }
  const dp = parseNum(params.get(`${prefix}dp`))
  const months = parseBoundedInt(params.get(`${prefix}n`), 1, MAX_MONTHS)
  const interest = parseNum(params.get(`${prefix}i`))
  const rp = params.get(`${prefix}rp`)
  const ee = params.get(`${prefix}ee`)
  const be = params.get(`${prefix}be`)
  const ex = params.get(`${prefix}ex`)

  if (dp != null && dp >= 0) base.downPayment = formatMoney(dp)
  if (months != null) base.months = months
  if (interest != null && interest >= 0) base.interest = interest
  if (RATE_PERIODS.has(rp)) base.ratePeriod = rp
  if (EXTRA_EFFECTS.has(ee)) base.extraEffect = ee
  if (be === '1' || be === 'true') {
    base.balloonEnabled = true
    const balloons = decodeExtras(ex, base.months)
    base.balloons = balloons
  } else if (ex) {
    base.balloonEnabled = true
    base.balloons = decodeExtras(ex, base.months)
  }
  if (params.get(`${prefix}s`) === 'sac') base.system = 'sac'
  const costInputs = decodeCosts(params, prefix)
  if (costInputs) base.costInputs = costInputs
  return base
}

/**
 * Serialize calculator inputs to URLSearchParams (omit defaults).
 * @param {object} state
 */
export function encodeState(state) {
  const params = new URLSearchParams()
  const mode = MODES.has(state.mode) ? state.mode : 'price'
  const pv = parseMoney(state.propertyValue)
  const direction = state.direction === 'inverse' ? 'inverse' : 'forward'

  if (pv !== DEFAULTS.propertyValue) params.set('pv', moneyParam(pv) ?? '0')

  if (mode !== 'price') params.set('m', mode)

  if (mode === 'ab') {
    encodeScenario('a', state.scenarioA || {}, params)
    encodeScenario('b', state.scenarioB || {}, params)
    encodeStartMonth(state, params)
    return params
  }

  const dp = parseMoney(state.downPayment)
  const months = parseBoundedInt(state.months, 1, MAX_MONTHS) ?? DEFAULTS.months
  const interest = Math.max(0, Number(state.interest) || 0)
  const rp = state.ratePeriod === 'aa' ? 'aa' : 'am'
  const ee = state.extraEffect === 'term' ? 'term' : 'payment'

  if (dp !== DEFAULTS.downPayment) params.set('dp', moneyParam(dp))
  if (months !== DEFAULTS.months) params.set('n', String(months))
  if (interest !== DEFAULTS.interest) params.set('i', String(interest))
  if (rp !== 'am') params.set('rp', rp)
  if (direction !== 'forward') params.set('dir', direction)

  if (direction === 'inverse') {
    const sf = state.solveFor === 'down' ? 'down' : 'principal'
    if (sf !== 'principal') params.set('sf', sf)
    const mp = parseMoney(state.maxPayment)
    if (mp !== DEFAULTS.maxPayment) params.set('mp', moneyParam(mp))
  }

  if (ee !== 'payment') params.set('ee', ee)

  if (state.balloonEnabled) {
    params.set('be', '1')
    const ex = encodeExtras(state.balloons, months)
    if (ex) params.set('ex', ex)
  }

  if (mode === 'growing') {
    const preset = PRESETS.has(state.activePreset) ? state.activePreset : null
    const controls = validCurveControls(state.curveControls)
      ? state.curveControls.map(Number)
      : null
    if (preset && curvesEqual(controls, curvePresets[preset])) {
      if (preset !== 'linear') params.set('p', preset)
    } else if (controls?.length === 6) {
      params.set('c', controls.map(v => String(Math.round(Number(v) * 1000) / 1000)).join(','))
    } else if (preset && preset !== 'linear') {
      params.set('p', preset)
    }
  }

  encodeCosts(state.costInputs, params)
  const indexRate = Number(String(state.advanced?.indexRate ?? '').replace(',', '.'))
  const sacreOn = mode === 'price' && state.sacre
  if (['price', 'sac', 'compare'].includes(mode) && !sacreOn && state.advanced?.indexOn && indexRate > 0) {
    params.set('ix', String(Math.round(indexRate * 1000) / 1000))
  }
  const income = parseMoney(state.advanced?.income)
  if (income > 0) params.set('renda', moneyParam(income))
  if (mode === 'price' && state.sacre) {
    params.set('sc', '1')
    const trPercent = parseTrInput(state.trRate) * 100
    if (trPercent > 0) params.set('tr', String(Math.round(trPercent * 1000) / 1000))
  }
  encodeStartMonth(state, params)
  return params
}

function encodeCosts(costInputs, params, prefix = '') {
  if (!costInputs) return
  const costs = parseCostInputs(costInputs)
  if (costs.upfront > 0) params.set(`${prefix}tu`, moneyParam(costs.upfront))
  if (costs.monthlyAdmin > 0) params.set(`${prefix}ta`, moneyParam(costs.monthlyAdmin))
  if (costs.mipMonthly > 0) params.set(`${prefix}mip`, String(costs.mipMonthly))
  if (costs.dfiAnnual > 0) params.set(`${prefix}dfi`, String(costs.dfiAnnual))
  if (costInputs.iof === '1') {
    params.set(`${prefix}iof`, '1')
    const daily = parseNum(String(costInputs.iofDaily ?? '').replace(',', '.'))
    const fixed = parseNum(String(costInputs.iofFixed ?? '').replace(',', '.'))
    if (daily != null && daily >= 0 && daily !== 0.0082) params.set(`${prefix}iofd`, String(daily))
    if (fixed != null && fixed >= 0 && fixed !== 0.38) params.set(`${prefix}ioff`, String(fixed))
  }
  if (costInputs.financeCharges === '1') params.set(`${prefix}fin`, '1')
}

function decodeCosts(params, prefix = '') {
  const costInputs = {}
  const tu = parseNum(params.get(`${prefix}tu`))
  if (tu != null && tu > 0) costInputs.upfront = formatMoney(tu)
  const ta = parseNum(params.get(`${prefix}ta`))
  if (ta != null && ta > 0) costInputs.monthlyAdmin = formatMoney(ta)
  const mip = parseNum(params.get(`${prefix}mip`))
  if (mip != null && mip > 0) costInputs.mipMonthly = String(mip).replace('.', ',')
  const dfi = parseNum(params.get(`${prefix}dfi`))
  if (dfi != null && dfi > 0) costInputs.dfiAnnual = String(dfi).replace('.', ',')
  if (params.get(`${prefix}iof`) === '1') {
    costInputs.iof = '1'
    const daily = parseNum(params.get(`${prefix}iofd`))
    const fixed = parseNum(params.get(`${prefix}ioff`))
    costInputs.iofDaily = String(daily != null && daily >= 0 ? daily : 0.0082).replace('.', ',')
    costInputs.iofFixed = String(fixed != null && fixed >= 0 ? fixed : 0.38).replace('.', ',')
  }
  if (params.get(`${prefix}fin`) === '1') costInputs.financeCharges = '1'
  return Object.keys(costInputs).length ? { ...EMPTY_COST_INPUTS, ...costInputs } : null
}

/**
 * Parse query string into a partial state object, or null if empty/useless.
 * @param {string|URLSearchParams} search
 */
export function decodeState(search) {
  const params = typeof search === 'string'
    ? new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
    : search

  if (![...params.keys()].length) return null

  const out = {}
  let touched = false

  const mode = params.get('m')
  if (MODES.has(mode)) {
    out.mode = mode
    touched = true
  }

  const pv = parseNum(params.get('pv'))
  if (pv != null && pv >= 0) {
    out.propertyValue = formatMoney(pv)
    touched = true
  }

  const sm = parseYearMonthInput(params.get('sm'))
  if (sm) {
    out.startMonth = sm
    touched = true
  }

  if (out.mode === 'ab' || mode === 'ab') {
    out.mode = 'ab'
    out.scenarioA = decodeScenario('a', params, {
      downPayment: formatMoney(DEFAULTS.downPayment),
      months: DEFAULTS.months,
      interest: DEFAULTS.interest,
      ratePeriod: 'am',
      balloonEnabled: false,
      balloons: [],
      extraEffect: 'payment'
    })
    out.scenarioB = decodeScenario('b', params, {
      downPayment: formatMoney(SCENARIO_B_DEFAULTS.down),
      months: SCENARIO_B_DEFAULTS.months,
      interest: SCENARIO_B_DEFAULTS.interest,
      ratePeriod: 'am',
      balloonEnabled: false,
      balloons: [],
      extraEffect: 'payment'
    })
    // If any a*/b* key present, mark touched
    for (const key of params.keys()) {
      if (key.startsWith('a') || key.startsWith('b')) touched = true
    }
    return touched ? out : null
  }

  const dp = parseNum(params.get('dp'))
  if (dp != null && dp >= 0) {
    out.downPayment = formatMoney(dp)
    touched = true
  }

  const months = parseBoundedInt(params.get('n'), 1, MAX_MONTHS)
  if (months != null) {
    out.months = months
    touched = true
  }

  const interest = parseNum(params.get('i'))
  if (interest != null && interest >= 0) {
    out.interest = interest
    touched = true
  }

  const rp = params.get('rp')
  if (RATE_PERIODS.has(rp)) {
    out.ratePeriod = rp
    touched = true
  }

  const dir = params.get('dir')
  if (DIRECTIONS.has(dir)) {
    out.direction = dir
    touched = true
  }

  const sf = params.get('sf')
  if (SOLVE_FOR.has(sf)) {
    out.solveFor = sf
    touched = true
  }

  const mp = parseNum(params.get('mp'))
  if (mp != null && mp >= 0) {
    out.maxPayment = formatMoney(mp)
    touched = true
  }

  const ee = params.get('ee')
  if (EXTRA_EFFECTS.has(ee)) {
    out.extraEffect = ee
    touched = true
  }

  const be = params.get('be')
  const ex = params.get('ex')
  if (be === '1' || be === 'true' || ex) {
    out.balloonEnabled = true
    out.balloons = decodeExtras(ex, out.months ?? DEFAULTS.months)
    touched = true
  }

  const costInputs = decodeCosts(params)
  if (costInputs) {
    out.costInputs = costInputs
    touched = true
  }

  if (params.get('sc') === '1') {
    out.sacre = true
    touched = true
  }
  const tr = parseNum(params.get('tr'))
  if (tr != null && tr > 0) {
    out.trRate = String(tr).replace('.', ',')
    touched = true
  }

  const ix = parseNum(params.get('ix'))
  if (ix != null && ix > 0) {
    out.advanced = { indexOn: true, indexRate: String(ix).replace('.', ',') }
    touched = true
  }
  const renda = parseNum(params.get('renda'))
  if (renda != null && renda > 0) {
    out.advanced = { ...out.advanced, income: formatMoney(renda) }
    touched = true
  }

  const preset = params.get('p')
  if (PRESETS.has(preset)) {
    out.activePreset = preset
    out.curveControls = [...curvePresets[preset]]
    touched = true
  }

  const curveRaw = params.get('c')
  if (curveRaw) {
    const parts = curveRaw.split(',').map(s => parseNum(s.trim()))
    if (validCurveControls(parts)) {
      out.curveControls = parts
      out.activePreset = 'custom'
      touched = true
    }
  }

  return touched ? out : null
}

export function buildShareUrl(state, loc = typeof window !== 'undefined' ? window.location : null) {
  const params = encodeState(state)
  const qs = params.toString()
  if (!loc) return qs ? `?${qs}` : '?'
  const base = `${loc.origin}${loc.pathname}`
  return qs ? `${base}?${qs}` : base
}

export function applyUrlToHistory(state, loc = typeof window !== 'undefined' ? window.location : null) {
  if (!loc || typeof history === 'undefined') return
  const params = encodeState(state)
  const qs = params.toString()
  const next = qs ? `${loc.pathname}?${qs}` : loc.pathname
  const current = `${loc.pathname}${loc.search}`
  if (next === current) return
  history.replaceState(null, '', next)
}
