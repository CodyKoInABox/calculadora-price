import { useCallback, useRef } from 'react'
import { curvePresets } from '../engine/math'

/**
 * Curve editor handlers. Dragging the curve recalculates on the next animation
 * frame (skipped in inverse mode); choosing a preset recalculates immediately.
 */
export function useCurveEditor(direction, setters, runSimulate) {
  const curveRaf = useRef(null)
  const latest = useRef({})
  latest.current = { runSimulate, direction }

  const onCurveChange = useCallback((next, presetId) => {
    setters.curveControls(next)
    setters.activePreset(presetId)
    if (latest.current.direction === 'inverse') return
    if (curveRaf.current) cancelAnimationFrame(curveRaf.current)
    curveRaf.current = requestAnimationFrame(() => {
      curveRaf.current = null
      latest.current.runSimulate({ curveControls: next, mode: 'growing' })
    })
  }, [setters])

  const onPreset = useCallback((id) => {
    const next = [...curvePresets[id]]
    setters.curveControls(next)
    setters.activePreset(id)
    latest.current.runSimulate({ curveControls: next, mode: 'growing' })
  }, [setters])

  return { onCurveChange, onPreset }
}
