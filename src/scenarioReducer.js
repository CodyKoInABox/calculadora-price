import { currentYearMonth, number } from './format'
import { DEFAULT_APP_STATE, cloneExtras, cloneScenario, defaultScenarioA, defaultScenarioB, newExtra } from './appState'

/**
 * Inputs of the financing calculator: everything that describes a simulation,
 * plus the A/B tab selection and the start month used by the schedule.
 * Pure (no React) so it can be unit-tested and reused by other UIs.
 */
export function createInitialScenarioState() {
  return {
    propertyValue: DEFAULT_APP_STATE.propertyValue,
    downPayment: DEFAULT_APP_STATE.downPayment,
    months: DEFAULT_APP_STATE.months,
    interest: DEFAULT_APP_STATE.interest,
    ratePeriod: DEFAULT_APP_STATE.ratePeriod,
    mode: DEFAULT_APP_STATE.mode,
    curveControls: [...DEFAULT_APP_STATE.curveControls],
    activePreset: DEFAULT_APP_STATE.activePreset,
    balloonEnabled: DEFAULT_APP_STATE.balloonEnabled,
    balloons: [],
    extraEffect: DEFAULT_APP_STATE.extraEffect,
    scenarioA: defaultScenarioA(),
    scenarioB: defaultScenarioB(),
    activeScenario: 'a',
    direction: DEFAULT_APP_STATE.direction,
    solveFor: DEFAULT_APP_STATE.solveFor,
    maxPayment: DEFAULT_APP_STATE.maxPayment,
    startMonth: currentYearMonth(),
    costInputs: DEFAULT_APP_STATE.costInputs,
    sacre: DEFAULT_APP_STATE.sacre,
    trRate: DEFAULT_APP_STATE.trRate,
    advanced: DEFAULT_APP_STATE.advanced
  }
}

/** Fields that can be replaced directly with a `set` action. */
export const SETTABLE_FIELDS = [
  'propertyValue', 'downPayment', 'months', 'interest', 'ratePeriod', 'mode',
  'curveControls', 'activePreset', 'balloonEnabled', 'balloons', 'extraEffect',
  'scenarioA', 'scenarioB', 'activeScenario', 'direction', 'solveFor',
  'maxPayment', 'startMonth', 'costInputs', 'sacre', 'trRate', 'advanced'
]

const activeKey = state => (state.activeScenario === 'a' ? 'scenarioA' : 'scenarioB')

function updateActive(state, updater) {
  const key = activeKey(state)
  return { ...state, [key]: updater(state[key]) }
}

/**
 * Applies a decoded URL / saved-scenario state, mirroring the old applyState:
 * missing fields fall back to defaults, except scenarios A/B and the start
 * month, which keep their current values when the decoded state omits them.
 * Returns { state, overrides } where overrides are the values to simulate with.
 */
export function applyDecoded(state, decoded) {
  const s = {
    ...DEFAULT_APP_STATE,
    ...decoded,
    scenarioA: decoded.scenarioA ?? state.scenarioA,
    scenarioB: decoded.scenarioB ?? state.scenarioB
  }
  const nextBalloons = cloneExtras(s.balloons)
  const nextA = cloneScenario(s.scenarioA)
  const nextB = cloneScenario(s.scenarioB)
  const nextControls = [...s.curveControls]

  const next = {
    ...state,
    propertyValue: s.propertyValue,
    downPayment: s.downPayment,
    months: s.months,
    interest: s.interest,
    ratePeriod: s.ratePeriod,
    mode: s.mode,
    direction: s.direction,
    solveFor: s.solveFor,
    maxPayment: s.maxPayment,
    extraEffect: s.extraEffect,
    balloonEnabled: s.balloonEnabled,
    balloons: nextBalloons,
    activePreset: s.activePreset,
    curveControls: nextControls,
    scenarioA: nextA,
    scenarioB: nextB,
    costInputs: s.costInputs,
    sacre: s.sacre,
    trRate: s.trRate,
    advanced: { ...DEFAULT_APP_STATE.advanced, ...s.advanced },
    startMonth: decoded.startMonth ? decoded.startMonth : state.startMonth
  }

  const overrides = {
    propertyValue: s.propertyValue,
    downPayment: s.downPayment,
    months: s.months,
    interest: s.interest,
    ratePeriod: s.ratePeriod,
    mode: s.mode,
    direction: s.direction,
    solveFor: s.solveFor,
    maxPayment: s.maxPayment,
    extraEffect: s.extraEffect,
    balloonEnabled: s.balloonEnabled,
    balloons: nextBalloons,
    curveControls: nextControls,
    scenarioA: nextA,
    scenarioB: nextB,
    costInputs: s.costInputs,
    sacre: s.sacre,
    trRate: s.trRate,
    advanced: { ...DEFAULT_APP_STATE.advanced, ...s.advanced }
  }
  return { state: next, overrides }
}

/** Scenario B as produced by "Copiar A → B". */
export function copyScenarioAToB(scenarioA) {
  return {
    downPayment: scenarioA.downPayment,
    months: scenarioA.months,
    interest: scenarioA.interest,
    ratePeriod: scenarioA.ratePeriod || 'am',
    balloonEnabled: scenarioA.balloonEnabled,
    balloons: cloneExtras(scenarioA.balloons),
    extraEffect: scenarioA.extraEffect || 'payment'
  }
}

/**
 * Action types:
 * - { type: 'set', field, value }            replace one field (value may be an updater function)
 * - { type: 'patchCosts', patch }           merge into costInputs
 * - { type: 'addBalloon' }
 * - { type: 'toggleBalloons', checked }
 * - { type: 'patchBalloon', id, patch }
 * - { type: 'removeBalloon', id }
 * - { type: 'updateActiveScenario', patch }
 * - { type: 'addScenarioBalloon' }
 * - { type: 'toggleScenarioBalloons', checked }
 * - { type: 'patchScenarioBalloon', id, patch }
 * - { type: 'removeScenarioBalloon', id }
 * - { type: 'copyAToB', scenarioB }         scenarioB computed by copyScenarioAToB
 * - { type: 'applyDecoded', decoded }
 * - { type: 'applySolved', out }            inverse solver wrote property/down back
 */
export function scenarioReducer(state, action) {
  switch (action.type) {
    case 'set': {
      if (!SETTABLE_FIELDS.includes(action.field)) return state
      const value = typeof action.value === 'function' ? action.value(state[action.field]) : action.value
      if (Object.is(value, state[action.field])) return state
      return { ...state, [action.field]: value }
    }
    case 'patchCosts':
      return { ...state, costInputs: { ...state.costInputs, ...action.patch } }
    case 'addBalloon':
      return { ...state, balloons: [...state.balloons, newExtra()] }
    case 'toggleBalloons': {
      const balloons = action.checked && state.balloons.length === 0 ? [newExtra()] : state.balloons
      return { ...state, balloonEnabled: action.checked, balloons }
    }
    case 'patchBalloon':
      return {
        ...state,
        balloons: state.balloons.map(b => (b.id === action.id ? { ...b, ...action.patch } : b))
      }
    case 'removeBalloon':
      return { ...state, balloons: state.balloons.filter(b => b.id !== action.id) }
    case 'updateActiveScenario':
      return updateActive(state, prev => ({ ...prev, ...action.patch }))
    case 'addScenarioBalloon':
      return updateActive(state, prev => ({ ...prev, balloons: [...prev.balloons, newExtra()] }))
    case 'toggleScenarioBalloons':
      return updateActive(state, prev => {
        const balloons = action.checked && prev.balloons.length === 0 ? [newExtra()] : prev.balloons
        return { ...prev, balloonEnabled: action.checked, balloons }
      })
    case 'patchScenarioBalloon':
      return updateActive(state, prev => ({
        ...prev,
        balloons: prev.balloons.map(b => (b.id === action.id ? { ...b, ...action.patch } : b))
      }))
    case 'removeScenarioBalloon':
      return updateActive(state, prev => ({
        ...prev,
        balloons: prev.balloons.filter(b => b.id !== action.id)
      }))
    case 'copyAToB':
      return { ...state, scenarioB: action.scenarioB }
    case 'applyDecoded':
      return applyDecoded(state, action.decoded).state
    case 'applySolved': {
      const out = action.out
      if (!out || out.error || !out.solved) return state
      if (out.solved === 'principal') return { ...state, propertyValue: number.format(out.property) }
      if (out.solved === 'down') return { ...state, downPayment: number.format(out.down) }
      return state
    }
    default:
      return state
  }
}
