import { useEffect, useRef } from 'react'
import { applyUrlToHistory, buildShareUrl, decodeState } from '../urlState'

/** Fields mirrored in the address bar / share link (includes the start month). */
export function shareableState(state) {
  return {
    propertyValue: state.propertyValue,
    downPayment: state.downPayment,
    months: state.months,
    interest: state.interest,
    ratePeriod: state.ratePeriod,
    mode: state.mode,
    direction: state.direction,
    solveFor: state.solveFor,
    maxPayment: state.maxPayment,
    extraEffect: state.extraEffect,
    balloonEnabled: state.balloonEnabled,
    balloons: state.balloons,
    activePreset: state.activePreset,
    curveControls: state.curveControls,
    scenarioA: state.scenarioA,
    scenarioB: state.scenarioB,
    startMonth: state.startMonth,
    costInputs: state.costInputs,
    sacre: state.sacre,
    trRate: state.trRate,
    advanced: state.advanced
  }
}

export function buildStateShareUrl(state) {
  return buildShareUrl(shareableState(state))
}

/**
 * Loads the calculator from the URL on mount and keeps the address bar in sync
 * (debounced) afterwards.
 * @returns {{ current: boolean }} ref that becomes true once hydration finished;
 *   callers must not write the URL or auto-recalculate before that.
 */
export function useUrlStateSync(state, { applyState, runSimulate }) {
  const urlSyncReady = useRef(false)
  const initial = useRef({ applyState, runSimulate })

  useEffect(() => {
    const decoded = decodeState(window.location.search)
    if (!decoded) {
      initial.current.runSimulate()
      urlSyncReady.current = true
      return
    }

    initial.current.applyState(decoded)

    // Allow URL writes after hydrate setters flush
    requestAnimationFrame(() => {
      urlSyncReady.current = true
    })
    // initial only
  }, [])

  const {
    propertyValue, downPayment, months, interest, ratePeriod, mode, direction,
    solveFor, maxPayment, extraEffect, balloonEnabled, balloons, activePreset,
    curveControls, scenarioA, scenarioB, startMonth, costInputs, sacre, trRate, advanced
  } = state

  useEffect(() => {
    if (!urlSyncReady.current) return
    const timer = setTimeout(() => {
      applyUrlToHistory(shareableState({
        propertyValue, downPayment, months, interest, ratePeriod, mode, direction,
        solveFor, maxPayment, extraEffect, balloonEnabled, balloons, activePreset,
        curveControls, scenarioA, scenarioB, startMonth, costInputs, sacre, trRate, advanced
      }))
    }, 150)
    return () => clearTimeout(timer)
  }, [
    propertyValue, downPayment, months, interest, ratePeriod, mode, direction,
    solveFor, maxPayment, extraEffect, balloonEnabled, balloons, activePreset,
    curveControls, scenarioA, scenarioB, startMonth, costInputs, sacre, trRate, advanced
  ])

  return urlSyncReady
}
