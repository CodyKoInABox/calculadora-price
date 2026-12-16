import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useReducer } from 'react'
import { act, memoryStorage, renderHook } from '../test/renderHook'
import { createInitialScenarioState, scenarioReducer } from '../scenarioReducer'
import { useScenarioActions } from './useScenarioActions'
import { useCurveEditor } from './useCurveEditor'
import { useSavedScenarios, scenarioQuery, SCENARIOS_EXPORT_FILENAME } from './useSavedScenarios'
import { useUrlStateSync, shareableState, buildStateShareUrl } from './useUrlStateSync'
import { useShareLink, SHARE_COPIED_MS } from './useShareLink'
import { useSimulation } from './useSimulation'
import { STORAGE_KEY } from '../savedScenarios'
import { decodeState, encodeState } from '../urlState'
import { curvePresets, parseMoney } from '../engine/math'

const tick = async ms => { await act(async () => { await vi.advanceTimersByTimeAsync(ms) }) }
const flushFrames = async () => { await act(async () => { await vi.runOnlyPendingTimersAsync() }) }

function useScenarioHarness() {
  const [scenario, dispatch] = useReducer(scenarioReducer, undefined, createInitialScenarioState)
  const sim = useSimulation(scenario, dispatch)
  const actions = useScenarioActions(scenario, dispatch, sim.runSimulate)
  return { scenario, dispatch, sim, actions }
}

describe('useScenarioActions', () => {
  it('exposes stable setters that update one field each', async () => {
    const h = renderHook(useScenarioHarness)
    const setters = h.result.current.actions.setters
    act(() => setters.months('120'))
    act(() => setters.propertyValue('300.000,00'))
    expect(h.result.current.scenario.months).toBe('120')
    expect(h.result.current.scenario.propertyValue).toBe('300.000,00')
    h.rerender()
    expect(h.result.current.actions.setters).toBe(setters)
  })

  it('selectMode / selectDirection / selectSolveFor update state and simulate with overrides', async () => {
    const h = renderHook(useScenarioHarness)
    act(() => h.result.current.actions.selectMode('compare'))
    expect(h.result.current.scenario.mode).toBe('compare')
    expect(h.result.current.sim.compareResult?.price?.schedule?.length).toBeGreaterThan(0)

    act(() => h.result.current.actions.selectDirection('inverse'))
    expect(h.result.current.scenario.direction).toBe('inverse')
    act(() => h.result.current.actions.selectSolveFor('down'))
    expect(h.result.current.scenario.solveFor).toBe('down')
  })

  it('applyState loads a decoded URL state and simulates it', async () => {
    const h = renderHook(useScenarioHarness)
    act(() => h.result.current.actions.applyState(decodeState('?pv=200000&dp=40000&n=100')))
    const { scenario, sim } = h.result.current
    expect(scenario.propertyValue).toBe('200.000,00')
    expect(scenario.downPayment).toBe('40.000,00')
    expect(Number(scenario.months)).toBe(100)
    expect(sim.result.schedule).toHaveLength(100)
    expect(sim.result.principal).toBeCloseTo(160000, 2)
  })

  it('copyAtoB copies scenario A into B and runs the A vs B comparison', async () => {
    const h = renderHook(useScenarioHarness)
    act(() => h.result.current.actions.setters.mode('ab'))
    act(() => h.result.current.actions.updateActiveScenario({ months: 60, interest: 2 }))
    act(() => h.result.current.actions.copyAtoB())
    const { scenario, sim } = h.result.current
    expect(scenario.scenarioB.months).toBe(60)
    expect(scenario.scenarioB.interest).toBe(2)
    expect(sim.abResult.a.schedule).toHaveLength(60)
    expect(sim.abResult.b.schedule).toHaveLength(60)
  })

  it('balloon and cost actions go through the reducer', async () => {
    const h = renderHook(useScenarioHarness)
    const a = () => h.result.current.actions
    act(() => a().toggleBalloons(true))
    expect(h.result.current.scenario.balloons).toHaveLength(1)
    act(() => a().addBalloon())
    expect(h.result.current.scenario.balloons).toHaveLength(2)
    const id = h.result.current.scenario.balloons[0].id
    act(() => a().patchBalloon(id, { month: 10 }))
    expect(h.result.current.scenario.balloons[0].month).toBe(10)
    act(() => a().removeBalloon(id))
    expect(h.result.current.scenario.balloons).toHaveLength(1)
    act(() => a().patchCosts({ upfront: '2.000,00' }))
    expect(h.result.current.scenario.costInputs.upfront).toBe('2.000,00')
  })
})

describe('useCurveEditor', () => {
  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', cb => setTimeout(cb, 0))
    vi.stubGlobal('cancelAnimationFrame', id => clearTimeout(id))
    vi.useFakeTimers()
  })

  function harness(direction) {
    return props => {
      const [scenario, dispatch] = useReducer(scenarioReducer, undefined, createInitialScenarioState)
      const calls = []
      const setters = {
        curveControls: v => { calls.push(['curveControls', v]); dispatch({ type: 'set', field: 'curveControls', value: v }) },
        activePreset: v => { calls.push(['activePreset', v]); dispatch({ type: 'set', field: 'activePreset', value: v }) }
      }
      const runs = (harness.runs ??= [])
      const curve = useCurveEditor(props?.direction ?? direction, setters, overrides => runs.push(overrides))
      return { scenario, curve, calls }
    }
  }

  it('updates controls and recalculates on the next animation frame', async () => {
    harness.runs = []
    const h = renderHook(harness('forward'))
    const next = [1, 1, 1, 1, 1, 1]
    act(() => h.result.current.curve.onCurveChange(next, null))
    expect(h.result.current.scenario.curveControls).toBe(next)
    expect(h.result.current.scenario.activePreset).toBe(null)
    expect(harness.runs).toHaveLength(0)
    await flushFrames()
    await flushFrames()
    expect(harness.runs).toEqual([{ curveControls: next, mode: 'growing' }])
  })

  it('coalesces rapid changes into one recalculation and skips it in inverse mode', async () => {
    harness.runs = []
    const h = renderHook(harness('forward'))
    act(() => h.result.current.curve.onCurveChange([1, 1, 1, 1, 1, 2], null))
    act(() => h.result.current.curve.onCurveChange([1, 1, 1, 1, 1, 3], null))
    await flushFrames()
    expect(harness.runs).toHaveLength(1)
    expect(harness.runs[0].curveControls[5]).toBe(3)

    harness.runs = []
    const inv = renderHook(harness('inverse'))
    act(() => inv.result.current.curve.onCurveChange([2, 2, 2, 2, 2, 2], null))
    await flushFrames()
    expect(harness.runs).toHaveLength(0)
    expect(inv.result.current.scenario.curveControls).toEqual([2, 2, 2, 2, 2, 2])
  })

  it('applies a preset and recalculates immediately', async () => {
    harness.runs = []
    const h = renderHook(harness('forward'))
    const id = Object.keys(curvePresets)[1]
    act(() => h.result.current.curve.onPreset(id))
    expect(h.result.current.scenario.activePreset).toBe(id)
    expect(h.result.current.scenario.curveControls).toEqual([...curvePresets[id]])
    expect(harness.runs).toEqual([{ curveControls: [...curvePresets[id]], mode: 'growing' }])
  })
})

describe('useSavedScenarios', () => {
  let storage
  beforeEach(() => {
    storage = memoryStorage()
    vi.stubGlobal('localStorage', storage)
  })

  const setup = (state = createInitialScenarioState()) => {
    const applied = []
    const h = renderHook(props => useSavedScenarios(props.state, d => applied.push(d)), { state })
    return { h, applied }
  }

  it('starts empty and persists saved scenarios to localStorage', async () => {
    const { h } = setup()
    expect(h.result.current.saved).toEqual([])
    act(() => h.result.current.onSaveScenario('  Casa  '))
    expect(h.result.current.saved).toHaveLength(1)
    expect(h.result.current.saved[0].name).toBe('Casa')
    expect(h.result.current.savedError).toBe(null)
    expect(JSON.parse(storage.getItem(STORAGE_KEY))).toHaveLength(1)
  })

  it('reads previously stored scenarios on mount', async () => {
    const state = { ...createInitialScenarioState(), months: 48 }
    storage.setItem(STORAGE_KEY, JSON.stringify([{ id: 'x', name: 'Antigo', query: scenarioQuery(state) }]))
    const { h } = setup()
    expect(h.result.current.saved.map(s => s.name)).toEqual(['Antigo'])
  })

  it('stores the same query as a share link, without the start month', async () => {
    const state = { ...createInitialScenarioState(), propertyValue: '500.000,00', startMonth: { year: 2031, month: 3 } }
    const { h } = setup(state)
    act(() => h.result.current.onSaveScenario('A'))
    const query = h.result.current.saved[0].query
    expect(query).toBe(encodeState({ ...state, startMonth: undefined }).toString())
    expect(query).toContain('pv=500000')
    expect(query).not.toContain('sm=')
  })

  it('reports an error for an empty name', async () => {
    const { h } = setup()
    act(() => h.result.current.onSaveScenario('   '))
    expect(h.result.current.savedError).toBe('Dê um nome ao cenário.')
    expect(h.result.current.saved).toEqual([])
  })

  it('loads a scenario through applyState and deletes it', async () => {
    const { h, applied } = setup({ ...createInitialScenarioState(), months: 72, propertyValue: '123.000,00' })
    act(() => h.result.current.onSaveScenario('S'))
    const item = h.result.current.saved[0]
    act(() => h.result.current.onLoadScenario(item))
    expect(applied).toHaveLength(1)
    expect(Number(applied[0].months)).toBe(72)
    expect(applied[0].propertyValue).toBe('123.000,00')
    act(() => h.result.current.onDeleteScenario(item.id))
    expect(h.result.current.saved).toEqual([])
    expect(JSON.parse(storage.getItem(STORAGE_KEY))).toEqual([])
  })

  it('exports and imports scenarios as JSON', async () => {
    const downloads = []
    vi.stubGlobal('URL', { createObjectURL: blob => { downloads.push(blob); return 'blob:x' }, revokeObjectURL: () => {} })
    const realCreate = globalThis.document.createElement
    globalThis.document.createElement = tag => (tag === 'a' ? { click() {} } : realCreate(tag))
    const { h } = setup()
    act(() => h.result.current.onSaveScenario('Exportado'))
    act(() => h.result.current.onExportScenarios())
    expect(downloads).toHaveLength(1)
    expect(SCENARIOS_EXPORT_FILENAME).toBe('cenarios-calculadora-price.json')
    const text = await downloads[0].text()
    expect(JSON.parse(text).scenarios[0].name).toBe('Exportado')

    act(() => h.result.current.onDeleteScenario(h.result.current.saved[0].id))
    await act(async () => h.result.current.onImportScenarios({ text: async () => text }))
    expect(h.result.current.saved.map(s => s.name)).toEqual(['Exportado'])

    await act(async () => h.result.current.onImportScenarios({ text: async () => 'nope' }))
    expect(h.result.current.savedError).toBe('O arquivo não é um JSON válido.')
  })

  it('compares selected scenarios and closes the comparison', async () => {
    const { h } = setup()
    act(() => h.result.current.onSaveScenario('A'))
    act(() => h.result.current.onSaveScenario('B'))
    act(() => h.result.current.onCompareScenarios(h.result.current.saved))
    expect(h.result.current.multiCompare).toBeTruthy()
    act(() => h.result.current.closeMultiCompare())
    expect(h.result.current.multiCompare).toBe(null)
  })

})

describe('useUrlStateSync', () => {
  let replaced
  beforeEach(() => {
    vi.useFakeTimers()
    replaced = []
    vi.stubGlobal('requestAnimationFrame', cb => setTimeout(cb, 0))
    vi.stubGlobal('location', { pathname: '/calculadora-price/', search: '' })
    vi.stubGlobal('history', { replaceState: (a, b, url) => replaced.push(url) })
  })

  it('simulates defaults on mount when the URL has no state, then marks ready', async () => {
    const runSimulate = vi.fn()
    const applyState = vi.fn()
    const h = renderHook(() => useUrlStateSync(createInitialScenarioState(), { applyState, runSimulate }))
    expect(runSimulate).toHaveBeenCalledTimes(1)
    expect(applyState).not.toHaveBeenCalled()
    expect(h.result.current.current).toBe(true)
  })

  it('hydrates from URL params and only becomes ready after the animation frame', async () => {
    globalThis.location.search = '?pv=250000&dp=50000&n=120'
    const runSimulate = vi.fn()
    const applyState = vi.fn()
    const h = renderHook(() => useUrlStateSync(createInitialScenarioState(), { applyState, runSimulate }))
    expect(applyState).toHaveBeenCalledTimes(1)
    expect(applyState.mock.calls[0][0]).toMatchObject({ propertyValue: '250.000,00', downPayment: '50.000,00', months: 120 })
    expect(runSimulate).not.toHaveBeenCalled()
    expect(h.result.current.current).toBe(false)
    await tick(0)
    expect(h.result.current.current).toBe(true)
  })

  it('writes changed inputs to the address bar after 150 ms', async () => {
    const noop = () => {}
    const h = renderHook(props => useUrlStateSync(props.state, { applyState: noop, runSimulate: noop }), { state: createInitialScenarioState() })
    const next = { ...createInitialScenarioState(), propertyValue: '333.000,00', months: 90 }
    h.rerender({ state: next })
    await tick(100)
    expect(replaced).toHaveLength(0)
    await tick(60)
    expect(replaced).toHaveLength(1)
    expect(replaced[0]).toContain('pv=333000')
    expect(replaced[0]).toContain('n=90')
  })

  it('shareableState includes the start month and matches buildShareUrl', async () => {
    const s = createInitialScenarioState()
    expect(shareableState(s)).toHaveProperty('startMonth')
    expect(buildStateShareUrl(s)).toBe(buildStateShareUrl({ ...s }))
  })
})

describe('useShareLink', () => {
  beforeEach(() => vi.useFakeTimers())

  it('copies the share URL and shows the confirmation for 2 s', async () => {
    const writeText = vi.fn(async () => {})
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const state = { ...createInitialScenarioState(), propertyValue: '444.000,00' }
    const h = renderHook(() => useShareLink(state))
    await act(async () => h.result.current.onCopyLink())
    expect(writeText).toHaveBeenCalledWith(buildStateShareUrl(state))
    expect(writeText.mock.calls[0][0]).toContain('pv=444000')
    expect(h.result.current.shareCopied).toBe(true)
    await tick(SHARE_COPIED_MS - 1)
    expect(h.result.current.shareCopied).toBe(true)
    await tick(1)
    expect(h.result.current.shareCopied).toBe(false)
  })

  it('falls back to the share sheet, then to a prompt', async () => {
    const share = vi.fn(async () => {})
    vi.stubGlobal('navigator', { clipboard: { writeText: async () => { throw new Error('denied') } }, share })
    const h = renderHook(() => useShareLink(createInitialScenarioState()))
    await act(async () => h.result.current.onCopyLink())
    expect(share).toHaveBeenCalledTimes(1)
    expect(share.mock.calls[0][0].title).toBe('Calculadora Price Avançada')

    const prompt = vi.fn()
    vi.stubGlobal('navigator', {})
    vi.stubGlobal('prompt', prompt)
    const h2 = renderHook(() => useShareLink(createInitialScenarioState()))
    await act(async () => h2.result.current.onCopyLink())
    expect(prompt).toHaveBeenCalledWith('Copie o link:', expect.any(String))
  })
})

describe('useSimulation', () => {
  function useHarness() {
    const [scenario, dispatch] = useReducer(scenarioReducer, undefined, createInitialScenarioState)
    return { scenario, dispatch, sim: useSimulation(scenario, dispatch) }
  }

  it('computes the Price installment from the closed-form formula', async () => {
    const h = renderHook(useHarness)
    await act(async () => h.result.current.sim.runSimulate())
    const { scenario, sim } = h.result.current
    const pv = parseMoney(scenario.propertyValue) - parseMoney(scenario.downPayment)
    const i = Number(scenario.interest) / 100
    const n = Number(scenario.months)
    const pmt = (pv * i) / (1 - (1 + i) ** -n)
    expect(sim.result.schedule).toHaveLength(n)
    expect(sim.result.schedule[0].payment).toBeCloseTo(pmt, 1)
    expect(Math.abs(sim.result.schedule.at(-1).balance)).toBeLessThan(0.01)
    expect(sim.result.cost).toBeTruthy()
    expect(sim.formError).toBe(null)
  })

  it('reports validation errors and clears the result', async () => {
    const h = renderHook(useHarness)
    await act(async () => h.result.current.sim.runSimulate())
    expect(h.result.current.sim.result).toBeTruthy()
    await act(async () => h.result.current.sim.runSimulate({ months: 0 }))
    expect(h.result.current.sim.formError).toBe('O prazo deve ser um número inteiro entre 1 e 600 meses.')
    expect(h.result.current.sim.result).toBe(null)
  })

  it('fills compare and A vs B results and clears the others', async () => {
    const h = renderHook(useHarness)
    await act(async () => h.result.current.sim.runSimulate({ mode: 'compare' }))
    expect(h.result.current.sim.compareResult.price).toBeTruthy()
    expect(h.result.current.sim.compareResult.sac).toBeTruthy()
    expect(h.result.current.sim.result).toBe(null)
    await act(async () => h.result.current.sim.runSimulate({ mode: 'ab' }))
    expect(h.result.current.sim.abResult.a).toBeTruthy()
    expect(h.result.current.sim.compareResult).toBe(null)
  })

  it('writes inverse-solver results back into the inputs', async () => {
    const h = renderHook(useHarness)
    act(() => h.result.current.dispatch({ type: 'applySolved', out: { solved: 'principal', property: 321000 } }))
    expect(h.result.current.scenario.propertyValue).toBe('321.000,00')
  })
})
