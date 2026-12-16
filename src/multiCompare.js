import { annualToMonthly, curvePresets, extrasToMap, monthlyToAnnual, parseMoney, simulateFinancing } from './engine/math'
import { computeCost, EMPTY_COST_INPUTS, parseCostInputs } from './engine/costs'
import { DEFAULT_DOWN, DEFAULT_INTEREST, DEFAULT_MONTHS, DEFAULT_PROPERTY } from './defaults'
import { number } from './format'
import { parseTrInput } from './engine/sacre'
import { decodeState } from './urlState'
import { indexMonthlyRate } from './components/CorrectionOptions'

export const MAX_COMPARE = 4

function monthlyRate(interestPct, period) {
  if (interestPct === '' || interestPct == null) return Number.NaN
  const parsed = Number(interestPct)
  if (!Number.isFinite(parsed) || parsed < 0) return Number.NaN
  const i = parsed / 100
  return period === 'aa' ? annualToMonthly(i) : i
}

const modeLabel = mode => (mode === 'growing' ? 'Curva' : mode === 'sac' ? 'SAC' : mode === 'sacre' ? 'SACRE' : 'Price')

// withIndex: a correção TR/IPCA vale na simulação e no Price × SAC, como na tela (não no A vs B).
function runWith(decoded, sc, mode, rawCosts, withIndex = true) {
  const months = sc.months ?? DEFAULT_MONTHS
  const ratePeriod = sc.ratePeriod ?? 'am'
  const interest = sc.interest ?? DEFAULT_INTEREST
  const rate = monthlyRate(interest, ratePeriod)
  const balloons = extrasToMap(Boolean(sc.balloonEnabled), sc.balloons ?? [], months)
  if (balloons?.error) return { error: balloons.error }
  const indexRate = withIndex && (mode === 'price' || mode === 'sac') && decoded.advanced?.indexOn ? indexMonthlyRate(decoded.advanced.indexRate) : 0
  const correctionRate = mode === 'sacre' ? parseTrInput(decoded.trRate) : indexRate

  const result = simulateFinancing({
    property: parseMoney(decoded.propertyValue ?? number.format(DEFAULT_PROPERTY)),
    down: parseMoney(sc.downPayment ?? number.format(DEFAULT_DOWN)),
    months,
    rate,
    mode,
    balloons,
    curveControls: decoded.curveControls ?? [...curvePresets.linear],
    extraEffect: sc.extraEffect ?? 'payment',
    correctionRate
  })
  if (result.error) return { error: result.error }

  const cost = computeCost({
    principal: result.principal,
    property: result.property,
    schedule: result.schedule,
    costs: parseCostInputs(rawCosts ?? EMPTY_COST_INPUTS)
  })

  return {
    result,
    cost: { ...cost, contractAnnual: monthlyToAnnual(rate) },
    modeLabel: modeLabel(mode),
    rateLabel: `${String(interest).replace('.', ',')}% ${ratePeriod === 'aa' ? 'a.a.' : 'a.m.'}`
  }
}

const scenarioSystem = scenario => (scenario?.system === 'sac' ? 'sac' : 'price')

/**
 * Runs one saved scenario (a share-link query) through the same engine path as the screen,
 * keeping its mode: "Price ou SAC?" gives two entries (Price e SAC) and "Comparar propostas"
 * gives A and B, each with its own system and costs. Each entry is
 * { suffix, result, cost, modeLabel, rateLabel } or { suffix, error }; suffix is '' for a single simulation.
 */
export function runSavedEntries(query) {
  const decoded = decodeState(query) ?? {}
  // encodeState omits m=price, so an absent mode means price
  const sourceMode = decoded.mode ?? 'price'

  if (sourceMode === 'compare') {
    return [
      { suffix: 'Price', ...runWith(decoded, decoded, 'price', decoded.costInputs) },
      { suffix: 'SAC', ...runWith(decoded, decoded, 'sac', decoded.costInputs) }
    ]
  }
  if (sourceMode === 'ab' && decoded.scenarioA && decoded.scenarioB) {
    return ['A', 'B'].map(side => {
      const scenario = side === 'A' ? decoded.scenarioA : decoded.scenarioB
      return { suffix: side, ...runWith(decoded, { ...decoded, ...scenario }, scenarioSystem(scenario), scenario.costInputs ?? decoded.costInputs, false) }
    })
  }

  let mode = sourceMode === 'growing' || sourceMode === 'sac' ? sourceMode : 'price'
  if (mode === 'price' && decoded.sacre) mode = 'sacre'
  return [{ suffix: '', ...runWith(decoded, decoded, mode, decoded.costInputs) }]
}

/** First entry of runSavedEntries (the single simulation, Price of a Price × SAC, or proposal A). */
export function runSavedScenario(query) {
  const entry = { ...runSavedEntries(query)[0] }
  delete entry.suffix
  return entry
}

/**
 * Runs up to MAX_COMPARE saved scenarios. A saved comparison expands into its two sides
 * ("Nome · Price" / "Nome · SAC", "Nome · A" / "Nome · B"). Each entry keeps its own error.
 */
export function compareSavedScenarios(items) {
  return items.slice(0, MAX_COMPARE).flatMap(item =>
    runSavedEntries(item.query).map(({ suffix, ...entry }) => ({
      id: suffix ? `${item.id}:${suffix}` : item.id,
      name: suffix ? `${item.name} · ${suffix}` : item.name,
      ...entry
    }))
  )
}
