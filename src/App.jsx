import { useCallback, useEffect, useId, useReducer, useRef, useState } from 'react'
import { curvePresets } from './engine/math'
import { formatMoneyInput, exportScheduleCsv, exportCompareCsv, exportAbCompareCsv, number } from './format'
import { exportAbReport, exportCompareReport, exportScheduleReport } from './exportPdf'
import CostsEditor from './components/CostsEditor'
import SacreOptions from './components/SacreOptions'
import ScenariosPanel from './components/ScenariosPanel'
import MultiComparePanel from './components/MultiComparePanel'
import IncomeLimit from './components/IncomeLimit'
import CurveEditor from './components/CurveEditor'
import ResultsPanel from './components/ResultsPanel'
import ComparePanel from './components/ComparePanel'
import AbComparePanel from './components/AbComparePanel'
import { AuthorCredit, FeedbackLink, SiteFooter } from './components/SiteMeta'
import HelpDialog, { HelpTrigger } from './components/HelpDialog'
import InterestField from './components/InterestField'
import ExtrasEditor from './components/ExtrasEditor'
import { useSimulation } from './hooks/useSimulation'
import { useShareLink } from './hooks/useShareLink'
import { useUrlStateSync } from './hooks/useUrlStateSync'
import { useSavedScenarios } from './hooks/useSavedScenarios'
import { applyDecoded, copyScenarioAToB, createInitialScenarioState, scenarioReducer } from './scenarioReducer'

const DIRECTION_HINTS = {
  forward: 'Informe imóvel, entrada, prazo e juros para ver a parcela.',
  inverse: 'Informe a parcela máxima que cabe no orçamento e veja quanto dá para financiar.'
}

const MODE_HINTS = {
  price: 'Parcelas fixas: os juros caem e a amortização cresce a cada mês.',
  growing: 'Você desenha se as parcelas sobem ou descem ao longo do prazo.',
  compare: 'Mostra a Tabela Price e a SAC no mesmo imóvel, taxa e prazo.',
  ab: 'Compara dois cenários independentes, cada um com taxa, prazo e extras próprios.'
}

export default function App() {
  const [scenario, dispatch] = useReducer(scenarioReducer, undefined, createInitialScenarioState)
  const {
    propertyValue, downPayment, months, interest, ratePeriod, mode, curveControls,
    activePreset, balloonEnabled, balloons, extraEffect, scenarioA, scenarioB,
    activeScenario, direction, solveFor, maxPayment, startMonth, costInputs, sacre, trRate
  } = scenario
  const setField = useCallback((field, value) => dispatch({ type: 'set', field, value }), [])
  const [helpOpen, setHelpOpen] = useState(false)
  const curveRaf = useRef(null)
  const propertyId = useId()
  const downId = useId()
  const monthsId = useId()
  const interestId = useId()
  const maxPaymentId = useId()

  const { result, compareResult, abResult, solving, formError, runSimulate } = useSimulation(scenario, dispatch)

  const applyState = decoded => {
    const { overrides } = applyDecoded(scenario, decoded)
    dispatch({ type: 'applyDecoded', decoded })

    runSimulate(overrides)
  }

  const {
    saved, savedError, multiCompare, closeMultiCompare, onSaveScenario, onLoadScenario,
    onDeleteScenario, onCompareScenarios, onExportScenarios, onImportScenarios
  } = useSavedScenarios(scenario, applyState)

  const urlSyncReady = useUrlStateSync(scenario, { applyState, runSimulate })

  const { shareCopied, onCopyLink } = useShareLink(scenario)

  const latest = useRef({})
  latest.current = { runSimulate, direction }

  const onCurveChange = useCallback((next, presetId) => {
    setField('curveControls', next)
    setField('activePreset', presetId)
    if (latest.current.direction === 'inverse') return
    if (curveRaf.current) cancelAnimationFrame(curveRaf.current)
    curveRaf.current = requestAnimationFrame(() => {
      curveRaf.current = null
      latest.current.runSimulate({ curveControls: next, mode: 'growing' })
    })
  }, [setField])

  const onPreset = useCallback((id) => {
    const next = [...curvePresets[id]]
    setField('curveControls', next)
    setField('activePreset', id)
    latest.current.runSimulate({ curveControls: next, mode: 'growing' })
  }, [setField])

  useEffect(() => {
    if (!urlSyncReady.current) return
    const timer = setTimeout(() => runSimulate(), 350)
    return () => clearTimeout(timer)
  }, [runSimulate, urlSyncReady])

  const addBalloon = () => dispatch({ type: 'addBalloon' })

  const toggleBalloons = checked => dispatch({ type: 'toggleBalloons', checked })

  const patchBalloon = (id, patch) => dispatch({ type: 'patchBalloon', id, patch })

  const removeBalloon = id => dispatch({ type: 'removeBalloon', id })

  const updateActiveScenario = patch => dispatch({ type: 'updateActiveScenario', patch })

  const addScenarioBalloon = () => dispatch({ type: 'addScenarioBalloon' })

  const toggleScenarioBalloons = checked => dispatch({ type: 'toggleScenarioBalloons', checked })

  const patchScenarioBalloon = (id, patch) => dispatch({ type: 'patchScenarioBalloon', id, patch })

  const removeScenarioBalloon = id => dispatch({ type: 'removeScenarioBalloon', id })

  const copyAtoB = () => {
    const next = copyScenarioAToB(scenarioA)
    dispatch({ type: 'copyAToB', scenarioB: next })
    runSimulate({ mode: 'ab', scenarioB: next })
  }

  const moneyChange = setter => e => setter(formatMoneyInput(e.target.value))

  const selectMode = next => {
    setField('mode', next)
    runSimulate({ mode: next })
  }

  const currentScenario = activeScenario === 'a' ? scenarioA : scenarioB
  const isAb = mode === 'ab'
  const isInverse = direction === 'inverse' && !isAb
  const rateLabel = `${String(interest).replace('.', ',')}% ${ratePeriod === 'aa' ? 'a.a.' : 'a.m.'}`
  const reportModeLabel = mode === 'growing' ? 'Curva' : sacre && !isInverse ? 'SACRE' : 'Price'
  const showProperty = !isInverse || solveFor === 'down'
  const showDown = !isInverse || solveFor === 'principal'
  const inverseSolved = isInverse
    ? (result?.solved ? result : (compareResult?.price?.solved ? compareResult.price : null))
    : null
  const showSolvedDown = inverseSolved?.solved === 'down'
  const showSolvedProperty = inverseSolved?.solved === 'principal'

  return (
    <main className="page">
      <header className="hero">
        <div className="hero-copy">
          <h1>Calculadora PRICE Avançada</h1>
          <p className="hero-lead">
            Compare Price e SAC, cenários A vs B (taxa, prazo, entrada e extras), curva interativa — no navegador, sem cadastro.
          </p>
        </div>
        <div className="hero-meta">
          <AuthorCredit />
          <HelpTrigger onClick={() => setHelpOpen(true)} />
          <FeedbackLink />
        </div>
        <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
      </header>

      <section className="workspace">
        <aside className="panel form-panel">
          <h2 className="panel-title">Dados do financiamento</h2>
          <p className="panel-subtitle">Preencha os campos abaixo para montar o fluxo completo.</p>

          {!isAb && (
            <div className="field">
              <label>Direção do cálculo</label>
              <div className="segmented">
                <button
                  type="button"
                  className={direction === 'forward' ? 'active' : ''}
                  onClick={() => {
                    setField('direction', 'forward')
                    runSimulate({ direction: 'forward' })
                  }}
                >
                  Calcular parcela
                </button>
                <button
                  type="button"
                  className={direction === 'inverse' ? 'active' : ''}
                  onClick={() => {
                    setField('direction', 'inverse')
                    runSimulate({ direction: 'inverse' })
                  }}
                >
                  A partir da parcela
                </button>
              </div>
              <p className="footnote mode-hint">{DIRECTION_HINTS[direction]}</p>
            </div>
          )}

          {showProperty && (
            <div className="field">
              <label htmlFor={propertyId}>Valor total do bem</label>
              <div className="input-wrap">
                <span className="prefix">R$</span>
                <input id={propertyId} className="has-prefix" value={propertyValue} onChange={moneyChange((value => setField('propertyValue', value)))} inputMode="decimal" />
              </div>
            </div>
          )}

          <div className="field">
            <label>Modelo de parcelas</label>
            <div className="segmented segmented-4">
              <button type="button" className={mode === 'price' ? 'active' : ''} onClick={() => selectMode('price')}>
                Price
              </button>
              <button type="button" className={mode === 'growing' ? 'active' : ''} onClick={() => selectMode('growing')}>
                Curva
              </button>
              <button type="button" className={mode === 'compare' ? 'active' : ''} onClick={() => selectMode('compare')}>
                Price × SAC
              </button>
              <button type="button" className={mode === 'ab' ? 'active' : ''} onClick={() => selectMode('ab')}>
                A vs B
              </button>
            </div>
            <p className="footnote mode-hint">{MODE_HINTS[mode]}</p>
          </div>

          {mode === 'price' && (
            <SacreOptions
              enabled={sacre}
              disabled={isInverse}
              onToggle={(value => setField('sacre', value))}
              trValue={trRate}
              onTrChange={(value => setField('trRate', value))}
            />
          )}

          {isAb ? (
            <>
              <div className="scenario-tabs">
                <div className="segmented">
                  <button type="button" className={activeScenario === 'a' ? 'active' : ''} onClick={() => setField('activeScenario', 'a')}>
                    Cenário A
                  </button>
                  <button type="button" className={activeScenario === 'b' ? 'active' : ''} onClick={() => setField('activeScenario', 'b')}>
                    Cenário B
                  </button>
                </div>
                <button type="button" className="scenario-copy" onClick={copyAtoB}>
                  Copiar A → B
                </button>
              </div>
              <p className={`scenario-label ${activeScenario}`}>
                Editando cenário {activeScenario.toUpperCase()}
              </p>

              <div className="field">
                <label htmlFor={downId}>Entrada</label>
                <div className="input-wrap">
                  <span className="prefix">R$</span>
                  <input
                    id={downId}
                    className="has-prefix"
                    value={currentScenario.downPayment}
                    onChange={e => updateActiveScenario({ downPayment: formatMoneyInput(e.target.value) })}
                    inputMode="decimal"
                  />
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor={monthsId}>Prazo</label>
                  <div className="input-wrap">
                    <input
                      id={monthsId}
                      type="number"
                      value={currentScenario.months}
                      min={1}
                      max={600}
                      className="has-suffix"
                      onChange={e => updateActiveScenario({ months: e.target.value })}
                    />
                    <span className="suffix">meses</span>
                  </div>
                </div>
                <InterestField
                  id={interestId}
                  interest={currentScenario.interest}
                  ratePeriod={currentScenario.ratePeriod || 'am'}
                  onInterestChange={value => updateActiveScenario({ interest: value })}
                  onPeriodChange={(nextPeriod, nextInterest) => {
                    updateActiveScenario({ ratePeriod: nextPeriod, interest: nextInterest })
                  }}
                />
              </div>

              <ExtrasEditor
                enabled={currentScenario.balloonEnabled}
                extras={currentScenario.balloons}
                extraEffect={currentScenario.extraEffect || 'payment'}
                onToggle={toggleScenarioBalloons}
                onEffectChange={value => updateActiveScenario({ extraEffect: value })}
                onAdd={addScenarioBalloon}
                onPatch={patchScenarioBalloon}
                onRemove={removeScenarioBalloon}
              />
            </>
          ) : (
            <>
              {isInverse && (
                <>
                  <div className="field">
                    <label>Resolver</label>
                    <div className="segmented">
                      <button
                        type="button"
                        className={solveFor === 'principal' ? 'active' : ''}
                        onClick={() => {
                          setField('solveFor', 'principal')
                          runSimulate({ solveFor: 'principal', direction: 'inverse' })
                        }}
                      >
                        Quanto financiar
                      </button>
                      <button
                        type="button"
                        className={solveFor === 'down' ? 'active' : ''}
                        onClick={() => {
                          setField('solveFor', 'down')
                          runSimulate({ solveFor: 'down', direction: 'inverse' })
                        }}
                      >
                        Entrada mínima
                      </button>
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor={maxPaymentId}>Parcela regular máxima</label>
                    <div className="input-wrap">
                      <span className="prefix">R$</span>
                      <input
                        id={maxPaymentId}
                        className="has-prefix"
                        value={maxPayment}
                        onChange={moneyChange((value => setField('maxPayment', value)))}
                        inputMode="decimal"
                      />
                    </div>
                    <p className="footnote">Pagamentos extras não entram neste limite.</p>
                  </div>

                  <IncomeLimit onApply={value => setField('maxPayment', value)} />
                </>
              )}

              {showDown && (
                <div className="field">
                  <label htmlFor={downId}>Entrada</label>
                  <div className="input-wrap">
                    <span className="prefix">R$</span>
                    <input id={downId} className="has-prefix" value={downPayment} onChange={moneyChange((value => setField('downPayment', value)))} inputMode="decimal" />
                  </div>
                </div>
              )}

              {showSolvedDown && (
                <div className="field">
                  <label htmlFor={downId}>Entrada mínima calculada{mode === 'compare' ? ' (Price)' : ''}</label>
                  <div className="input-wrap">
                    <span className="prefix">R$</span>
                    <input
                      id={downId}
                      className="has-prefix"
                      value={number.format(inverseSolved.down)}
                      readOnly
                      aria-readonly="true"
                    />
                  </div>
                  {mode === 'compare' && compareResult?.sac?.solved === 'down' && (
                    <p className="footnote" style={{ marginTop: 8 }}>
                      SAC: {number.format(compareResult.sac.down)}
                    </p>
                  )}
                </div>
              )}

              {showSolvedProperty && (
                <div className="field">
                  <label htmlFor={propertyId}>Valor total do bem calculado{mode === 'compare' ? ' (Price)' : ''}</label>
                  <div className="input-wrap">
                    <span className="prefix">R$</span>
                    <input
                      id={propertyId}
                      className="has-prefix"
                      value={number.format(inverseSolved.property)}
                      readOnly
                      aria-readonly="true"
                    />
                  </div>
                  {mode === 'compare' && compareResult?.sac?.solved === 'principal' && (
                    <p className="footnote" style={{ marginTop: 8 }}>
                      SAC: total {number.format(compareResult.sac.property)}
                    </p>
                  )}
                </div>
              )}

              <div className="field-row">
                <div className="field">
                  <label htmlFor={monthsId}>Prazo</label>
                  <div className="input-wrap">
                    <input id={monthsId} type="number" value={months} min={1} max={600} className="has-suffix" onChange={e => setField('months', e.target.value)} />
                    <span className="suffix">meses</span>
                  </div>
                </div>
                <InterestField
                  id={interestId}
                  interest={interest}
                  ratePeriod={ratePeriod}
                  onInterestChange={(value => setField('interest', value))}
                  onPeriodChange={(nextPeriod, nextInterest) => {
                    setField('ratePeriod', nextPeriod)
                    setField('interest', nextInterest)
                  }}
                />
              </div>

              {mode === 'growing' && (
                <div className="conditional visible">
                  <CurveEditor
                    controls={curveControls}
                    activePreset={activePreset}
                    onChange={onCurveChange}
                    onPreset={onPreset}
                  />
                  <div className="footnote">A altura representa o peso relativo de cada parcela. O sistema converte o desenho em valores reais e ajusta o fluxo para liquidar todo o saldo.</div>
                </div>
              )}

              <ExtrasEditor
                enabled={balloonEnabled}
                extras={balloons}
                extraEffect={extraEffect}
                onToggle={toggleBalloons}
                onEffectChange={(value => setField('extraEffect', value))}
                onAdd={addBalloon}
                onPatch={patchBalloon}
                onRemove={removeBalloon}
              />

              <CostsEditor
                values={costInputs}
                onChange={patch => dispatch({ type: 'patchCosts', patch })}
              />
            </>
          )}

          <ScenariosPanel
            items={saved}
            error={savedError}
            onSave={onSaveScenario}
            onLoad={onLoadScenario}
            onDelete={onDeleteScenario}
            onExport={onExportScenarios}
            onImport={onImportScenarios}
            onCompare={onCompareScenarios}
          />

          {formError && <p className="form-error" role="alert">{formError}</p>}
          <button className="calculate" type="button" onClick={() => runSimulate()}>
            {isInverse ? (solving ? 'Calculando…' : 'Calcular limite') : 'Calcular financiamento'}
          </button>
          <button className="share-link" type="button" onClick={onCopyLink}>
            {shareCopied ? 'Link copiado!' : 'Copiar link'}
          </button>
          <p className="footnote">Simulação estimativa. Tarifas, seguros, correção monetária e impostos não estão incluídos. O link na barra de endereço carrega esta simulação.</p>
        </aside>

        <div className={`results${solving ? ' is-solving' : ''}`} aria-busy={solving}>
          {multiCompare && <MultiComparePanel items={multiCompare} onClose={closeMultiCompare} />}
          <div className="print-only print-banner">
            <strong>Calculadora PRICE</strong>
            <span>
              {mode === 'ab'
                ? `Bem ${propertyValue} · A vs B`
                : `Bem ${propertyValue} · Entrada ${downPayment} · ${months} meses`}
            </span>
          </div>
          {mode === 'ab' && (
            <AbComparePanel
              a={abResult?.a}
              b={abResult?.b}
              startMonth={startMonth}
              onStartMonthChange={(value => setField('startMonth', value))}
              onExport={() => exportAbCompareCsv(abResult?.a?.schedule, abResult?.b?.schedule, startMonth)}
              onExportPdf={() => exportAbReport(abResult)}
            />
          )}
          {mode === 'compare' && (
            <ComparePanel
              price={compareResult?.price}
              sac={compareResult?.sac}
              startMonth={startMonth}
              onStartMonthChange={(value => setField('startMonth', value))}
              onExport={() => exportCompareCsv(compareResult?.price?.schedule, compareResult?.sac?.schedule, startMonth)}
              onExportPdf={() => exportCompareReport(compareResult, { rateLabel })}
            />
          )}
          {mode !== 'ab' && mode !== 'compare' && (
            <ResultsPanel
              result={result}
              mode={mode}
              startMonth={startMonth}
              onStartMonthChange={(value => setField('startMonth', value))}
              onExport={() => exportScheduleCsv(result?.schedule, startMonth)}
              onExportPdf={() => exportScheduleReport(result, { startMonth, modeLabel: reportModeLabel, rateLabel })}
            />
          )}
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
