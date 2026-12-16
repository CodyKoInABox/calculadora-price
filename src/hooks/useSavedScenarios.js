import { useEffect, useState } from 'react'
import { encodeState, decodeState } from '../urlState'
import { addSaved, exportFile, importFile, mergeImported, readSaved, removeSaved, writeSaved } from '../savedScenarios'
import { getStorage } from '../appState'
import { compareSavedScenarios } from '../multiCompare'
import { saveBlob } from '../download'

export const SCENARIOS_EXPORT_FILENAME = 'cenarios-calculadora-price.json'

/** Query string stored for a scenario: same encoding as a share link, without the start month. */
export function scenarioQuery(state) {
  return encodeState({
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
    costInputs: state.costInputs,
    sacre: state.sacre,
    trRate: state.trRate,
    advanced: state.advanced
  }).toString()
}

/**
 * Saved scenarios persisted in localStorage, JSON export/import and the
 * multi-scenario comparison.
 * @param {object} state current calculator inputs (scenario reducer state)
 * @param {(decoded: object) => void} applyState loads a decoded scenario into the calculator
 */
export function useSavedScenarios(state, applyState) {
  const [saved, setSaved] = useState(() => readSaved(getStorage()))
  const [savedError, setSavedError] = useState(null)
  const [multiCompare, setMultiCompare] = useState(null)

  useEffect(() => {
    writeSaved(getStorage(), saved)
  }, [saved])

  const onSaveScenario = name => {
    const next = addSaved(saved, { name, query: scenarioQuery(state) })
    if (next.error) {
      setSavedError(next.error)
      return
    }
    setSavedError(null)
    setSaved(next.list)
  }

  const onLoadScenario = item => {
    setSavedError(null)
    applyState(decodeState(item.query) ?? {})
  }

  const onDeleteScenario = id => setSaved(prev => removeSaved(prev, id))

  const onCompareScenarios = selectedItems => setMultiCompare(compareSavedScenarios(selectedItems))

  const closeMultiCompare = () => setMultiCompare(null)

  const onExportScenarios = () => {
    saveBlob(SCENARIOS_EXPORT_FILENAME, exportFile(saved), 'application/json')
  }

  const onImportScenarios = async file => {
    const result = importFile(await file.text())
    if (result.error) {
      setSavedError(result.error)
      return
    }
    setSavedError(null)
    setSaved(prev => mergeImported(prev, result.scenarios))
  }

  return {
    saved,
    savedError,
    multiCompare,
    closeMultiCompare,
    onSaveScenario,
    onLoadScenario,
    onDeleteScenario,
    onCompareScenarios,
    onExportScenarios,
    onImportScenarios
  }
}
