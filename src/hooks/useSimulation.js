import { useCallback, useRef, useState } from 'react'
import { parseMoney, monthlyToAnnual } from '../engine/math'
import { computeCost, parseCostInputs } from '../engine/costs'
import { parseTrInput } from '../engine/sacre'
import { indexMonthlyRate } from '../components/CorrectionOptions'
import { parseChargeInputs, simulateWithCharges, withUpfrontIof } from '../charges'
import { solveInBackground } from '../solverClient'
import { prepareScheduleInputs, runScenario, toMonthlyRate } from '../appState'

/**
 * Runs the financing simulation (Price, Curva, Price x SAC, A vs B, inverse
 * solver in a worker, SACRE) for the current inputs and holds its outputs.
 * `runSimulate(overrides)` computes with the given overrides on top of `scenario`.
 */
export function useSimulation(scenario, dispatch) {
  const {
    mode, curveControls, balloons, balloonEnabled, extraEffect, months, propertyValue,
    downPayment, interest, ratePeriod, scenarioA, scenarioB, direction, solveFor,
    maxPayment, costInputs, sacre, trRate, advanced
  } = scenario
  const [result, setResult] = useState(null)
  const [compareResult, setCompareResult] = useState(null)
  const [abResult, setAbResult] = useState(null)
  const [solving, setSolving] = useState(false)
  const [formError, setFormError] = useState(null)
  const solveToken = useRef(0)

  const runSimulate = useCallback(async (overrides = {}) => {
    const nextMode = overrides.mode ?? mode
    const nextControls = overrides.curveControls ?? curveControls
    const nextBalloons = overrides.balloons ?? balloons
    const nextEnabled = overrides.balloonEnabled ?? balloonEnabled
    const nextEffect = overrides.extraEffect ?? extraEffect
    const nextDirection = overrides.direction ?? direction
    const nextSolveFor = overrides.solveFor ?? solveFor
    const property = parseMoney(overrides.propertyValue ?? propertyValue)
    const down = parseMoney(overrides.downPayment ?? downPayment)
    const targetPayment = parseMoney(overrides.maxPayment ?? maxPayment)
    const nextRatePeriod = overrides.ratePeriod ?? ratePeriod
    const rate = toMonthlyRate(overrides.interest ?? interest, nextRatePeriod)
    const nextA = overrides.scenarioA ?? scenarioA
    const nextB = overrides.scenarioB ?? scenarioB
    const useInverse = nextDirection === 'inverse' && nextMode !== 'ab'
    // SACRE is a Price variant for direct calculation only (inverse and compare stay on Price/SAC)
    const sacreOn = (overrides.sacre ?? sacre) && nextMode === 'price' && !useInverse
    const engineMode = sacreOn ? 'sacre' : nextMode
    const nextAdvanced = overrides.advanced ?? advanced
    // Correção monetária (TR/IPCA) na Price e no SAC, inclusive em Price × SAC e no cálculo inverso
    const indexRate = !sacreOn && nextAdvanced?.indexOn && ['price', 'sac', 'compare'].includes(nextMode)
      ? indexMonthlyRate(nextAdvanced.indexRate)
      : 0
    const correctionRate = sacreOn ? parseTrInput(overrides.trRate ?? trRate) : indexRate
    const rawCosts = overrides.costInputs ?? costInputs
    const costs = parseCostInputs(rawCosts)
    // IOF e tarifas financiados só no cálculo direto; no inverso e no A vs B o IOF é pago à parte.
    const charges = parseChargeInputs(rawCosts)
    const chargeOptions = { iof: charges.iof, finance: charges.finance, fees: costs.upfront }
    // scenarioCosts: no A vs B cada proposta tem seus seguros e taxas (sem eles, usa os gerais).
    const withCost = (rawOut, rateValue, scenarioCosts = null) => {
      if (rawOut.error) return rawOut
      const ownCosts = scenarioCosts ? parseCostInputs(scenarioCosts) : costs
      const ownIof = scenarioCosts ? parseChargeInputs(scenarioCosts).iof : charges.iof
      const out = withUpfrontIof(rawOut, ownIof)
      const financed = out.charges?.financed || 0
      const upfront = (financed > 0 ? 0 : ownCosts.upfront) + (out.charges?.upfrontIof || 0)
      return {
        ...out,
        cost: {
          ...computeCost({ principal: out.principal, property: out.property, schedule: out.schedule, costs: { ...ownCosts, upfront }, withheld: financed }),
          contractAnnual: monthlyToAnnual(rateValue)
        }
      }
    }
    const token = ++solveToken.current
    const isStale = () => token !== solveToken.current
    if (!useInverse) setSolving(false)
    setFormError(null)

    const reportError = message => {
      if (nextMode === 'ab') setAbResult(null)
      else if (nextMode === 'compare') setCompareResult(null)
      else setResult(null)
      setFormError(message)
    }

    const runInverse = async jobs => {
      setSolving(true)
      try {
        const outs = await solveInBackground(jobs)
        if (!outs || isStale()) return null
        return outs
      } catch (error) {
        if (!isStale()) reportError(error.message)
        return null
      } finally {
        if (!isStale()) setSolving(false)
      }
    }

    const syncSolvedFields = out => dispatch({ type: 'applySolved', out })

    if (nextMode === 'ab') {
      const outA = runScenario(property, nextA)
      const outB = runScenario(property, nextB)
      if (outA.error || outB.error) {
        reportError(outA.error || outB.error)
        return
      }
      setAbResult({
        a: withCost(outA, toMonthlyRate(nextA.interest, nextA.ratePeriod || 'am'), nextA.costInputs),
        b: withCost(outB, toMonthlyRate(nextB.interest, nextB.ratePeriod || 'am'), nextB.costInputs)
      })
      setResult(null)
      setCompareResult(null)
      return
    }

    const prepared = prepareScheduleInputs(
      nextEnabled,
      nextBalloons,
      overrides.months ?? months
    )
    if (prepared.error) {
      reportError(prepared.error)
      return
    }
    const nextMonths = prepared.months
    const balloonMap = prepared.balloons

    if (nextMode === 'compare') {
      const shared = {
        property,
        down,
        months: nextMonths,
        rate,
        balloons: balloonMap,
        extraEffect: nextEffect,
        curveControls: nextControls,
        correctionRate
      }
      let priceOut
      let sacOut
      if (useInverse) {
        const inverseShared = {
          ...shared,
          targetPayment,
          solveFor: nextSolveFor
        }
        const outs = await runInverse([
          { kind: 'inverse', payload: { ...inverseShared, mode: 'price' } },
          { kind: 'inverse', payload: { ...inverseShared, mode: 'sac' } }
        ])
        if (!outs) return
        priceOut = outs[0]
        sacOut = outs[1]
      } else {
        priceOut = simulateWithCharges({ ...shared, mode: 'price' }, chargeOptions)
        sacOut = simulateWithCharges({ ...shared, mode: 'sac' }, chargeOptions)
      }
      if (priceOut.error || sacOut.error) {
        reportError(priceOut.error || sacOut.error)
        return
      }
      if (useInverse) syncSolvedFields(priceOut)
      setCompareResult({ price: withCost(priceOut, rate), sac: withCost(sacOut, rate) })
      setResult(null)
      setAbResult(null)
      return
    }

    let out
    if (useInverse) {
      const outs = await runInverse([{
        kind: 'inverse',
        payload: {
          property,
          down,
          months: nextMonths,
          rate,
          mode: nextMode,
          balloons: balloonMap,
          extraEffect: nextEffect,
          curveControls: nextControls,
          targetPayment,
          solveFor: nextSolveFor,
          correctionRate
        }
      }])
      if (!outs) return
      out = outs[0]
    } else {
      out = simulateWithCharges({
        property,
        down,
        months: nextMonths,
        rate,
        mode: engineMode,
        correctionRate,
        balloons: balloonMap,
        extraEffect: nextEffect,
        curveControls: nextControls
      }, chargeOptions)
      // Mesmo cenário sem extras, para "Amortizar ou investir?"
      if (!out.error && balloonMap.size > 0) {
        const noExtras = simulateWithCharges({
          property,
          down,
          months: nextMonths,
          rate,
          mode: engineMode,
          correctionRate,
          balloons: new Map(),
          extraEffect: nextEffect,
          curveControls: nextControls
        }, chargeOptions)
        if (!noExtras.error) out = { ...out, noExtras: { schedule: noExtras.schedule, totalInterest: noExtras.totalInterest } }
      }
    }

    if (out.error) {
      reportError(out.error)
      return
    }
    if (useInverse) syncSolvedFields(out)
    setResult(withCost(out, rate))
    setCompareResult(null)
    setAbResult(null)
  }, [mode, curveControls, balloons, balloonEnabled, extraEffect, months, propertyValue, downPayment, interest, ratePeriod, scenarioA, scenarioB, direction, solveFor, maxPayment, costInputs, sacre, trRate, advanced, dispatch])

  return { result, compareResult, abResult, solving, formError, runSimulate }
}
