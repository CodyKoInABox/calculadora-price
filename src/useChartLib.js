import { useEffect, useState } from 'react'

let chartPromise = null

/** Loads Chart.js (with the components registered in ./charts) on first use. */
export function loadChart() {
  if (!chartPromise) {
    chartPromise = import('./charts').then(mod => mod.default)
    // Allow a retry (for example after coming back online) if the chunk failed to load.
    chartPromise.catch(() => {
      chartPromise = null
    })
  }
  return chartPromise
}

/**
 * Returns the Chart.js constructor once its chunk has loaded, or null before.
 * Chart effects should depend on the returned value and bail out while it is null.
 */
export default function useChartLib() {
  const [Chart, setChart] = useState(null)

  useEffect(() => {
    let active = true
    loadChart().then(
      loaded => {
        if (active) setChart(() => loaded)
      },
      () => {}
    )
    return () => {
      active = false
    }
  }, [])

  return Chart
}
