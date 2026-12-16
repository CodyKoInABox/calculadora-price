import { useEffect, useId, useReducer, useState } from 'react'
import { formatMoneyInput, exportScheduleCsv, exportCompareCsv, exportAbCompareCsv, number } from './format'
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
import { useCurveEditor } from './hooks/useCurveEditor'
import { useScenarioActions } from './hooks/useScenarioActions'
import { useSimulation } from './hooks/useSimulation'
import { useShareLink } from './hooks/useShareLink'
import { useUrlStateSync } from './hooks/useUrlStateSync'
import { useSavedScenarios } from './hooks/useSavedScenarios'
import { createInitialScenarioState, scenarioReducer } from './scenarioReducer'
import { loadExportPdf } from './exportPdfLoader'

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
  const [helpOpen, setHelpOpen] = useState(false)
  const propertyId = useId()
  const downId = useId()
  const monthsId = useId()
  const interestId = useId()
  const maxPaymentId = useId()

  const { result, compareResult, abResult, solving, formError, runSimulate } = useSimulation(scenario, dispatch)
  const { setters, ...actions } = useScenarioActions(scenario, dispatch, runSimulate)
  const {
    applyState, copyAtoB, selectMode, selectDirection, selectSolveFor,
    addBalloon, toggleBalloons, patchBalloon, removeBalloon, patchCosts,
    updateActiveScenario, addScenarioBalloon, toggleScenarioBalloons,
    patchScenarioBalloon, removeScenarioBalloon
  } = actions

  const {
    saved, savedError, multiCompare, closeMultiCompare, onSaveScenario, onLoadScenario,
    onDeleteScenario, onCompareScenarios, onExportScenarios, onImportScenarios
  } = useSavedScenarios(scenario, applyState)

  const urlSyncReady = useUrlStateSync(scenario, { applyState, runSimulate })

  const { shareCopied, onCopyLink } = useShareLink(scenario)

  const { onCurveChange, onPreset } = useCurveEditor(direction, setters, runSimulate)

  useEffect(() => {
    if (!urlSyncReady.current) return
    const timer = setTimeout(() => runSimulate(), 350)
    return () => clearTimeout(timer)
  }, [runSimulate, urlSyncReady])

  const moneyChange = setter => e => setter(formatMoneyInput(e.target.value))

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
                  onClick={() => selectDirection('forward')}
                >
                  Calcular parcela
                </button>
                <button
                  type="button"
                  className={direction === 'inverse' ? 'active' : ''}
                  onClick={() => selectDirection('inverse')}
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
                <input id={propertyId} className="has-prefix" value={propertyValue} onChange={moneyChange(setters.propertyValue)} inputMode="decimal" />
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
              onToggle={setters.sacre}
              trValue={trRate}
              onTrChange={setters.trRate}
            />
          )}

          {isAb ? (
            <>
              <div className="scenario-tabs">
                <div className="segmented">
                  <button type="button" className={activeScenario === 'a' ? 'active' : ''} onClick={() => setters.activeScenario('a')}>
                    Cenário A
                  </button>
                  <button type="button" className={activeScenario === 'b' ? 'active' : ''} onClick={() => setters.activeScenario('b')}>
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
                        onClick={() => selectSolveFor('principal')}
                      >
                        Quanto financiar
                      </button>
                      <button
                        type="button"
                        className={solveFor === 'down' ? 'active' : ''}
                        onClick={() => selectSolveFor('down')}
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
                        onChange={moneyChange(setters.maxPayment)}
                        inputMode="decimal"
                      />
                    </div>
                    <p className="footnote">Pagamentos extras não entram neste limite.</p>
                  </div>

                  <IncomeLimit onApply={value => setters.maxPayment(value)} />
                </>
              )}

              {showDown && (
                <div className="field">
                  <label htmlFor={downId}>Entrada</label>
                  <div className="input-wrap">
                    <span className="prefix">R$</span>
                    <input id={downId} className="has-prefix" value={downPayment} onChange={moneyChange(setters.downPayment)} inputMode="decimal" />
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
                    <input id={monthsId} type="number" value={months} min={1} max={600} className="has-suffix" onChange={e => setters.months(e.target.value)} />
                    <span className="suffix">meses</span>
                  </div>
                </div>
                <InterestField
                  id={interestId}
                  interest={interest}
                  ratePeriod={ratePeriod}
                  onInterestChange={setters.interest}
                  onPeriodChange={(nextPeriod, nextInterest) => {
                    setters.ratePeriod(nextPeriod)
                    setters.interest(nextInterest)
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
                onEffectChange={setters.extraEffect}
                onAdd={addBalloon}
                onPatch={patchBalloon}
                onRemove={removeBalloon}
              />

              <CostsEditor
                values={costInputs}
                onChange={patchCosts}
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
              onStartMonthChange={setters.startMonth}
              onExport={() => exportAbCompareCsv(abResult?.a?.schedule, abResult?.b?.schedule, startMonth)}
              onExportPdf={() => loadExportPdf().then(m => m.exportAbReport(abResult))}
            />
          )}
          {mode === 'compare' && (
            <ComparePanel
              price={compareResult?.price}
              sac={compareResult?.sac}
              startMonth={startMonth}
              onStartMonthChange={setters.startMonth}
              onExport={() => exportCompareCsv(compareResult?.price?.schedule, compareResult?.sac?.schedule, startMonth)}
              onExportPdf={() => loadExportPdf().then(m => m.exportCompareReport(compareResult, { rateLabel }))}
            />
          )}
          {mode !== 'ab' && mode !== 'compare' && (
            <ResultsPanel
              result={result}
              mode={mode}
              startMonth={startMonth}
              onStartMonthChange={setters.startMonth}
              onExport={() => exportScheduleCsv(result?.schedule, startMonth)}
              onExportPdf={() => loadExportPdf().then(m => m.exportScheduleReport(result, { startMonth, modeLabel: reportModeLabel, rateLabel }))}
            />
          )}
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
