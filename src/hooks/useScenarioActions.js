import { useMemo } from 'react'
import { SETTABLE_FIELDS, applyDecoded, copyScenarioAToB } from '../scenarioReducer'

/**
 * Binds scenario reducer actions to callbacks for the UI.
 * `setters.<field>(value)` replaces a field (value may be an updater function, as with useState).
 * `applyState(decoded)` loads a decoded URL / saved scenario and simulates it.
 */
export function useScenarioActions(scenario, dispatch, runSimulate) {
  const { scenarioA } = scenario

  const setters = useMemo(() => Object.fromEntries(
    SETTABLE_FIELDS.map(field => [field, value => dispatch({ type: 'set', field, value })])
  ), [dispatch])

  const actions = useMemo(() => {

    const applyState = decoded => {
      const { overrides } = applyDecoded(scenario, decoded)
      dispatch({ type: 'applyDecoded', decoded })
      runSimulate(overrides)
    }

    const copyAtoB = () => {
      const next = copyScenarioAToB(scenarioA)
      dispatch({ type: 'copyAToB', scenarioB: next })
      runSimulate({ mode: 'ab', scenarioB: next })
    }

    const selectMode = next => {
      setters.mode(next)
      runSimulate({ mode: next })
    }

    const selectDirection = next => {
      setters.direction(next)
      runSimulate({ direction: next })
    }

    const selectSolveFor = next => {
      setters.solveFor(next)
      runSimulate({ solveFor: next, direction: 'inverse' })
    }

    return {
      applyState,
      copyAtoB,
      selectMode,
      selectDirection,
      selectSolveFor,
      addBalloon: () => dispatch({ type: 'addBalloon' }),
      toggleBalloons: checked => dispatch({ type: 'toggleBalloons', checked }),
      patchBalloon: (id, patch) => dispatch({ type: 'patchBalloon', id, patch }),
      removeBalloon: id => dispatch({ type: 'removeBalloon', id }),
      patchCosts: patch => dispatch({ type: 'patchCosts', patch }),
      updateActiveScenario: patch => dispatch({ type: 'updateActiveScenario', patch }),
      addScenarioBalloon: () => dispatch({ type: 'addScenarioBalloon' }),
      toggleScenarioBalloons: checked => dispatch({ type: 'toggleScenarioBalloons', checked }),
      patchScenarioBalloon: (id, patch) => dispatch({ type: 'patchScenarioBalloon', id, patch }),
      removeScenarioBalloon: id => dispatch({ type: 'removeScenarioBalloon', id }),
    }
  }, [scenario, scenarioA, setters, dispatch, runSimulate])

  return { setters, ...actions }
}
