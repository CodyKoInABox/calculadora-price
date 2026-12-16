import { describe, expect, it } from 'vitest'
import {
  applyDecoded,
  copyScenarioAToB,
  createInitialScenarioState,
  scenarioReducer
} from './scenarioReducer'
import { DEFAULT_APP_STATE, defaultScenarioA, defaultScenarioB } from './appState'
import { decodeState, encodeState } from './urlState'
import { currentYearMonth } from './format'

const init = () => createInitialScenarioState()
const reduce = (state, ...actions) => actions.reduce(scenarioReducer, state)

describe('createInitialScenarioState', () => {
  it('matches the previous useState defaults', () => {
    const s = init()
    expect(s.propertyValue).toBe(DEFAULT_APP_STATE.propertyValue)
    expect(s.downPayment).toBe(DEFAULT_APP_STATE.downPayment)
    expect(s.months).toBe(DEFAULT_APP_STATE.months)
    expect(s.interest).toBe(DEFAULT_APP_STATE.interest)
    expect(s.mode).toBe('price')
    expect(s.direction).toBe('forward')
    expect(s.activeScenario).toBe('a')
    expect(s.balloons).toEqual([])
    expect(s.scenarioA).toEqual(defaultScenarioA())
    expect(s.scenarioB).toEqual(defaultScenarioB())
    expect(s.startMonth).toEqual(currentYearMonth())
  })

  it('returns fresh arrays each time', () => {
    const a = init()
    const b = init()
    expect(a.curveControls).not.toBe(b.curveControls)
    expect(a.curveControls).toEqual(b.curveControls)
  })
})

describe('set', () => {
  it('replaces a field without mutating the previous state', () => {
    const s = init()
    const next = scenarioReducer(s, { type: 'set', field: 'months', value: 120 })
    expect(next.months).toBe(120)
    expect(s.months).toBe(DEFAULT_APP_STATE.months)
  })

  it('accepts an updater function like useState', () => {
    const s = reduce(init(), { type: 'set', field: 'balloons', value: [{ id: 1 }, { id: 2 }] })
    const next = scenarioReducer(s, { type: 'set', field: 'balloons', value: prev => prev.filter(b => b.id !== 1) })
    expect(next.balloons).toEqual([{ id: 2 }])
  })

  it('ignores unknown fields and no-op updates', () => {
    const s = init()
    expect(scenarioReducer(s, { type: 'set', field: 'nope', value: 1 })).toBe(s)
    expect(scenarioReducer(s, { type: 'set', field: 'mode', value: 'price' })).toBe(s)
    expect(scenarioReducer(s, { type: 'unknown' })).toBe(s)
  })
})

describe('costs', () => {
  it('merges a patch into costInputs', () => {
    const s = init()
    const next = scenarioReducer(s, { type: 'patchCosts', patch: { upfront: '1.000,00' } })
    expect(next.costInputs).toEqual({ ...s.costInputs, upfront: '1.000,00' })
    expect(s.costInputs.upfront).not.toBe('1.000,00')
  })
})

describe('balloons', () => {
  it('adds extras with unique ids', () => {
    const s = reduce(init(), { type: 'addBalloon' }, { type: 'addBalloon' })
    expect(s.balloons).toHaveLength(2)
    expect(s.balloons[0].id).not.toBe(s.balloons[1].id)
  })

  it('creates one extra when enabling with an empty list, keeps existing ones otherwise', () => {
    const on = scenarioReducer(init(), { type: 'toggleBalloons', checked: true })
    expect(on.balloonEnabled).toBe(true)
    expect(on.balloons).toHaveLength(1)
    const off = scenarioReducer(on, { type: 'toggleBalloons', checked: false })
    expect(off.balloonEnabled).toBe(false)
    expect(off.balloons).toBe(on.balloons)
    const again = scenarioReducer(off, { type: 'toggleBalloons', checked: true })
    expect(again.balloons).toBe(on.balloons)
  })

  it('patches and removes by id', () => {
    const s = reduce(init(), { type: 'addBalloon' }, { type: 'addBalloon' })
    const [a, b] = s.balloons
    const patched = scenarioReducer(s, { type: 'patchBalloon', id: b.id, patch: { month: 12 } })
    expect(patched.balloons[1].month).toBe(12)
    expect(patched.balloons[0]).toBe(a)
    const removed = scenarioReducer(patched, { type: 'removeBalloon', id: a.id })
    expect(removed.balloons.map(x => x.id)).toEqual([b.id])
  })
})

describe('A vs B scenarios', () => {
  it('edits only the active scenario', () => {
    const s = init()
    const a = scenarioReducer(s, { type: 'updateActiveScenario', patch: { months: 60 } })
    expect(a.scenarioA.months).toBe(60)
    expect(a.scenarioB).toBe(s.scenarioB)
    const b = reduce(a, { type: 'set', field: 'activeScenario', value: 'b' }, { type: 'updateActiveScenario', patch: { months: 48 } })
    expect(b.scenarioB.months).toBe(48)
    expect(b.scenarioA.months).toBe(60)
  })

  it('handles extras of the active scenario', () => {
    let s = reduce(init(), { type: 'set', field: 'activeScenario', value: 'b' }, { type: 'toggleScenarioBalloons', checked: true })
    expect(s.scenarioB.balloonEnabled).toBe(true)
    expect(s.scenarioB.balloons).toHaveLength(1)
    s = scenarioReducer(s, { type: 'addScenarioBalloon' })
    expect(s.scenarioB.balloons).toHaveLength(2)
    const [x, y] = s.scenarioB.balloons
    s = scenarioReducer(s, { type: 'patchScenarioBalloon', id: x.id, patch: { amount: '5.000,00' } })
    expect(s.scenarioB.balloons[0].amount).toBe('5.000,00')
    s = scenarioReducer(s, { type: 'removeScenarioBalloon', id: y.id })
    expect(s.scenarioB.balloons.map(e => e.id)).toEqual([x.id])
    expect(s.scenarioA.balloons).toEqual([])
  })

  it('copies A to B with cloned extras and defaults for missing fields', () => {
    const a = { ...defaultScenarioA(), balloons: [{ id: 99, recurrence: 'once', month: 6, amount: '1,00' }] }
    delete a.ratePeriod
    delete a.extraEffect
    const b = copyScenarioAToB(a)
    expect(b.ratePeriod).toBe('am')
    expect(b.extraEffect).toBe('payment')
    expect(b.balloons[0]).toMatchObject({ month: 6, amount: '1,00' })
    expect(b.balloons[0].id).not.toBe(99)
    const s = scenarioReducer({ ...init(), scenarioA: a }, { type: 'copyAToB', scenarioB: b })
    expect(s.scenarioB).toBe(b)
  })
})

describe('applyDecoded', () => {
  it('loads a shared URL and resets fields missing from it to defaults', () => {
    const edited = reduce(init(),
      { type: 'set', field: 'interest', value: 3 },
      { type: 'set', field: 'sacre', value: true },
      { type: 'addBalloon' })
    const decoded = decodeState('?pv=250000&dp=50000&n=120')
    const next = scenarioReducer(edited, { type: 'applyDecoded', decoded })
    expect(next.propertyValue).toBe('250.000,00')
    expect(next.downPayment).toBe('50.000,00')
    expect(next.months).toBe(120)
    expect(next.interest).toBe(DEFAULT_APP_STATE.interest)
    expect(next.sacre).toBe(false)
    expect(next.balloons).toEqual([])
  })

  it('keeps scenarios A/B and the start month when the decoded state omits them', () => {
    const s = reduce(init(),
      { type: 'updateActiveScenario', patch: { months: 77 } },
      { type: 'set', field: 'startMonth', value: { year: 2030, month: 5 } })
    const next = scenarioReducer(s, { type: 'applyDecoded', decoded: decodeState('?pv=300000') })
    expect(next.scenarioA.months).toBe(77)
    expect(next.scenarioB).toEqual(s.scenarioB)
    expect(next.startMonth).toEqual({ year: 2030, month: 5 })
    expect(next.activeScenario).toBe('a')
  })

  it('loads A/B scenarios and the start month from an A vs B link', () => {
    const decoded = decodeState('?m=ab&an=60&bn=48&sm=2031-02')
    const next = scenarioReducer(init(), { type: 'applyDecoded', decoded })
    expect(next.mode).toBe('ab')
    expect(Number(next.scenarioA.months)).toBe(60)
    expect(Number(next.scenarioB.months)).toBe(48)
    expect(next.startMonth).toEqual({ year: 2031, month: 2 })
  })

  it('gives decoded extras fresh ids and returns simulation overrides', () => {
    const decoded = decodeState('?n=24&be=1&ex=once:6:10000')
    const { state, overrides } = applyDecoded(init(), decoded)
    expect(state.balloonEnabled).toBe(true)
    expect(state.balloons).toHaveLength(1)
    expect(state.balloons[0].id).toBeTypeOf('number')
    expect(overrides.balloons).toBe(state.balloons)
    expect(overrides.months).toBe(24)
    expect(overrides).not.toHaveProperty('startMonth')
  })

  it('round-trips through encodeState', () => {
    const s = reduce(init(),
      { type: 'set', field: 'propertyValue', value: '450.000,00' },
      { type: 'set', field: 'months', value: 300 },
      { type: 'set', field: 'mode', value: 'growing' })
    const query = encodeState(s).toString()
    const next = scenarioReducer(init(), { type: 'applyDecoded', decoded: decodeState(query) })
    expect(next.propertyValue).toBe('450.000,00')
    expect(Number(next.months)).toBe(300)
    expect(next.mode).toBe('growing')
  })
})

describe('applySolved', () => {
  it('writes the solved property or down payment back formatted', () => {
    const s = init()
    expect(scenarioReducer(s, { type: 'applySolved', out: { solved: 'principal', property: 123456.789 } }).propertyValue).toBe('123.456,79')
    expect(scenarioReducer(s, { type: 'applySolved', out: { solved: 'down', down: 1000 } }).downPayment).toBe('1.000,00')
  })

  it('ignores missing, failed or unsolved results', () => {
    const s = init()
    expect(scenarioReducer(s, { type: 'applySolved', out: null })).toBe(s)
    expect(scenarioReducer(s, { type: 'applySolved', out: { error: 'x', solved: 'down', down: 1 } })).toBe(s)
    expect(scenarioReducer(s, { type: 'applySolved', out: {} })).toBe(s)
  })
})
