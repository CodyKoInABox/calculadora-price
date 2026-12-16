import { useEffect, useId, useReducer } from 'react'
import { exportScheduleCsv, exportCompareCsv, exportAbCompareCsv, number } from './format'
import CostsEditor from './components/CostsEditor'
import SacreOptions from './components/SacreOptions'
import CorrectionOptions from './components/CorrectionOptions'
import ScenariosPanel from './components/ScenariosPanel'
import MultiComparePanel from './components/MultiComparePanel'
import IncomeLimit from './components/IncomeLimit'
import CurveEditor from './components/CurveEditor'
import ResultsPanel from './components/ResultsPanel'
import SimulatorLinks from './components/SimulatorLinks'
import { canLinkSimulation } from './pageLinks'
import InvestPanel from './components/InvestPanel'
import ComparePanel from './components/ComparePanel'
import AbComparePanel from './components/AbComparePanel'
import { SiteFooter } from './components/SiteMeta'
import InterestField from './components/InterestField'
import MoneyField from './components/MoneyField'
import TermField from './components/TermField'
import ModeTabs from './components/ModeTabs'
import AdvancedOptions from './components/AdvancedOptions'
import { parseMoney } from './engine/math'
import { EMPTY_COST_INPUTS } from './engine/costs'
import { downPaymentHint } from './formHints'
import ExtrasEditor from './components/ExtrasEditor'
import { useCurveEditor } from './hooks/useCurveEditor'
import { useScenarioActions } from './hooks/useScenarioActions'
import { useSimulation } from './hooks/useSimulation'
import { useShareLink } from './hooks/useShareLink'
import { useUrlStateSync } from './hooks/useUrlStateSync'
import { useSavedScenarios } from './hooks/useSavedScenarios'
import { createInitialScenarioState, scenarioReducer } from './scenarioReducer'
import { loadExportPdf } from './exportPdfLoader'
import { BRAND_NAME, BRAND_TAGLINE } from './brand'

const DIRECTION_HINTS = {
  forward: 'Informe o valor, a entrada, o prazo e os juros.',
  inverse: 'Informe a parcela que cabe no orçamento e veja até quanto dá para financiar.'
}

const MODE_HINTS = {
  price: 'Tabela Price: parcelas iguais; os juros caem e a amortização cresce a cada mês.',
  sac: 'SAC: amortização igual todo mês; a parcela começa maior e cai, e o total de juros é menor.',
  growing: 'Você desenha se as parcelas sobem ou descem ao longo do prazo.'
}


export default function App() {
  const [scenario, dispatch] = useReducer(scenarioReducer, undefined, createInitialScenarioState)
  const {
    propertyValue, downPayment, months, interest, ratePeriod, mode, curveControls,
    activePreset, balloonEnabled, balloons, extraEffect, scenarioA, scenarioB,
    activeScenario, direction, solveFor, maxPayment, startMonth, costInputs, sacre, trRate, advanced
  } = scenario
  const propertyId = useId()
  const downId = useId()
  const monthsId = useId()
  const interestId = useId()
  const maxPaymentId = useId()
  const incomeId = useId()
  const directionLabelId = useId()
  const solveLabelId = useId()
  const systemLabelId = useId()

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

  const currentScenario = activeScenario === 'a' ? scenarioA : scenarioB
  const isAb = mode === 'ab'
  const isInverse = direction === 'inverse' && !isAb
  const rateLabel = `${String(interest).replace('.', ',')}% ${ratePeriod === 'aa' ? 'a.a.' : 'a.m.'}`
  const showProperty = !isInverse || solveFor === 'down'
  const showDown = !isInverse || solveFor === 'principal'
  const inverseSolved = isInverse
    ? (result?.solved ? result : (compareResult?.price?.solved ? compareResult.price : null))
    : null
  // Só no Price ou SAC? o campo mostra o valor calculado (com o da SAC na dica); na simulação simples ele já é o destaque do resultado.
  const showSolvedDown = mode === 'compare' && inverseSolved?.solved === 'down'
  const showSolvedProperty = mode === 'compare' && inverseSolved?.solved === 'principal'
  const isSimple = mode === 'price' || mode === 'sac' || mode === 'growing'
  const downHint = downPaymentHint(propertyValue, downPayment)
  const costsActive = Object.values(costInputs || {}).some(v => parseMoney(v) > 0)
  const scenarioCostsActive = Object.values(currentScenario.costInputs ?? costInputs ?? {}).some(v => parseMoney(v) > 0)
  const sacreActive = mode === 'price' && sacre && !isInverse
  const correctionAvailable = (mode === 'price' || mode === 'sac' || mode === 'compare') && !sacreActive
  const correctionActive = correctionAvailable && advanced?.indexOn
  const reportModeLabel = (mode === 'growing' ? 'Curva' : mode === 'sac' ? 'SAC' : sacreActive ? 'SACRE' : 'Price') + (correctionActive ? ' + correção' : '')
  const incomeValue = parseMoney(advanced?.income)
  const advancedCount = [sacreActive, correctionActive, balloonEnabled, costsActive, incomeValue > 0].filter(Boolean).length
  const advancedSummary = mode === 'price'
    ? 'Renda, SACRE, correção monetária, extras, seguros e taxas'
    : mode === 'growing'
      ? 'Renda, pagamentos extras, seguros e taxas'
      : 'Renda, correção monetária, extras, seguros e taxas'

  return (
    <main className="page">
      <header className="page-head">
        <h1>Simulador de financiamento</h1>
        <p className="page-lead">{BRAND_TAGLINE} Grátis, direto no navegador, sem cadastro.</p>
      </header>

      <ModeTabs mode={mode} onSelect={selectMode} />

      <section className="workspace">
        <aside className="panel form-panel" aria-label="Dados do financiamento">
          {!isAb && (
            <div className="field">
              <span className="field-label" id={directionLabelId}>O que você quer descobrir?</span>
              <div className="segmented" role="group" aria-labelledby={directionLabelId}>
                <button
                  type="button"
                  className={direction === 'forward' ? 'active' : ''}
                  aria-pressed={direction === 'forward'}
                  onClick={() => selectDirection('forward')}
                >
                  Calcular parcela
                </button>
                <button
                  type="button"
                  className={direction === 'inverse' ? 'active' : ''}
                  aria-pressed={direction === 'inverse'}
                  onClick={() => selectDirection('inverse')}
                >
                  Quanto posso financiar
                </button>
              </div>
              <p className="field-hint">{DIRECTION_HINTS[direction]}</p>
            </div>
          )}

          {isAb && (
            <MoneyField id={propertyId} label="Valor do bem" value={propertyValue} onChange={setters.propertyValue} hint="Igual nos dois cenários." />
          )}

          {isAb ? (
            <div className="scenario-box">
              <div className="scenario-tabs">
                <div className="segmented" role="group" aria-label="Cenário em edição">
                  <button type="button" className={activeScenario === 'a' ? 'active a' : ''} aria-pressed={activeScenario === 'a'} onClick={() => setters.activeScenario('a')}>
                    Cenário A
                  </button>
                  <button type="button" className={activeScenario === 'b' ? 'active b' : ''} aria-pressed={activeScenario === 'b'} onClick={() => setters.activeScenario('b')}>
                    Cenário B
                  </button>
                </div>
                <button type="button" className="btn-small scenario-copy" onClick={copyAtoB}>
                  Copiar A → B
                </button>
              </div>
              <p className={`scenario-label ${activeScenario}`}>
                Editando cenário {activeScenario.toUpperCase()}
              </p>

              <MoneyField
                id={downId}
                label="Entrada"
                value={currentScenario.downPayment}
                onChange={value => updateActiveScenario({ downPayment: value })}
              />

              <div className="field-row">
                <TermField id={monthsId} value={currentScenario.months} onChange={value => updateActiveScenario({ months: value })} />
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

              <div className="field">
                <span className="field-label" id={systemLabelId}>Formato das parcelas</span>
                <div className="segmented" role="group" aria-labelledby={systemLabelId}>
                  <button type="button" className={currentScenario.system !== 'sac' ? 'active' : ''} aria-pressed={currentScenario.system !== 'sac'} onClick={() => updateActiveScenario({ system: 'price' })}>
                    Fixas (Price)
                  </button>
                  <button type="button" className={currentScenario.system === 'sac' ? 'active' : ''} aria-pressed={currentScenario.system === 'sac'} onClick={() => updateActiveScenario({ system: 'sac' })}>
                    Decrescentes (SAC)
                  </button>
                </div>
              </div>

              <AdvancedOptions
                activeCount={(currentScenario.balloonEnabled ? 1 : 0) + (scenarioCostsActive ? 1 : 0)}
                summary="Pagamentos extras, seguros e taxas deste cenário"
              >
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

                <CostsEditor
                  values={currentScenario.costInputs ?? costInputs ?? EMPTY_COST_INPUTS}
                  canFinance={false}
                  onChange={patch => updateActiveScenario({
                    costInputs: { ...(currentScenario.costInputs ?? costInputs ?? EMPTY_COST_INPUTS), ...patch }
                  })}
                />
              </AdvancedOptions>
            </div>
          ) : (
            <>
              {isInverse && (
                <>
                  <div className="field">
                    <span className="field-label" id={solveLabelId}>Calcular</span>
                    <div className="segmented" role="group" aria-labelledby={solveLabelId}>
                      <button
                        type="button"
                        className={solveFor === 'principal' ? 'active' : ''}
                        aria-pressed={solveFor === 'principal'}
                        onClick={() => selectSolveFor('principal')}
                      >
                        Valor máximo do bem
                      </button>
                      <button
                        type="button"
                        className={solveFor === 'down' ? 'active' : ''}
                        aria-pressed={solveFor === 'down'}
                        onClick={() => selectSolveFor('down')}
                      >
                        Entrada mínima
                      </button>
                    </div>
                  </div>

                  <MoneyField
                    id={maxPaymentId}
                    label="Parcela máxima que cabe no orçamento"
                    value={maxPayment}
                    onChange={setters.maxPayment}
                    hint="Pagamentos extras não entram neste limite."
                  />

                  <IncomeLimit onApply={value => setters.maxPayment(value)} />
                </>
              )}

              {showProperty && (
                <MoneyField id={propertyId} label="Valor do bem" value={propertyValue} onChange={setters.propertyValue} />
              )}

              {showSolvedProperty && (
                <MoneyField
                  id={propertyId}
                  label={`Valor máximo do bem${mode === 'compare' ? ' (Price)' : ''}`}
                  value={inverseSolved.property}
                  readOnly
                  hint={mode === 'compare' && compareResult?.sac?.solved === 'principal'
                    ? `SAC: R$ ${number.format(compareResult.sac.property)}`
                    : 'Calculado a partir da parcela máxima.'}
                />
              )}

              {showDown && (
                <MoneyField id={downId} label="Entrada" value={downPayment} onChange={setters.downPayment} hint={downHint} />
              )}

              {showSolvedDown && (
                <MoneyField
                  id={downId}
                  label={`Entrada mínima${mode === 'compare' ? ' (Price)' : ''}`}
                  value={inverseSolved.down}
                  readOnly
                  hint={mode === 'compare' && compareResult?.sac?.solved === 'down'
                    ? `SAC: R$ ${number.format(compareResult.sac.down)}`
                    : 'Calculada a partir da parcela máxima.'}
                />
              )}

              <div className="field-row">
                <TermField id={monthsId} value={months} onChange={setters.months} />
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

              {isSimple && (
                <div className="field">
                  <span className="field-label" id={systemLabelId}>Formato das parcelas</span>
                  <div className="segmented segmented-3" role="group" aria-labelledby={systemLabelId}>
                    <button type="button" className={mode === 'price' ? 'active' : ''} aria-pressed={mode === 'price'} onClick={() => selectMode('price')}>
                      Price (fixas)
                    </button>
                    <button type="button" className={mode === 'sac' ? 'active' : ''} aria-pressed={mode === 'sac'} onClick={() => selectMode('sac')}>
                      SAC
                    </button>
                    <button type="button" className={mode === 'growing' ? 'active' : ''} aria-pressed={mode === 'growing'} onClick={() => selectMode('growing')}>
                      Curva livre
                    </button>
                  </div>
                  <p className="field-hint">{MODE_HINTS[mode]}</p>
                </div>
              )}

              {mode === 'growing' && (
                <div className="conditional visible">
                  <CurveEditor
                    controls={curveControls}
                    activePreset={activePreset}
                    onChange={onCurveChange}
                    onPreset={onPreset}
                  />
                  <p className="field-hint">A altura representa o peso relativo de cada parcela. O sistema converte o desenho em valores reais e ajusta o fluxo para liquidar todo o saldo.</p>
                </div>
              )}

              <AdvancedOptions activeCount={advancedCount} summary={advancedSummary}>
                {!isInverse && (
                  <MoneyField
                    id={incomeId}
                    label="Renda mensal bruta (opcional)"
                    value={advanced?.income ?? ''}
                    placeholder="0,00"
                    onChange={value => setters.advanced({ ...advanced, income: value })}
                    hint="Mostra quanto da renda a parcela compromete. Alerta acima de 30%."
                  />
                )}

                {mode === 'price' && (
                  <SacreOptions
                    enabled={sacre}
                    disabled={isInverse}
                    onToggle={setters.sacre}
                    trValue={trRate}
                    onTrChange={setters.trRate}
                  />
                )}

                {correctionAvailable && (
                  <CorrectionOptions
                    enabled={Boolean(advanced?.indexOn)}
                    rate={advanced?.indexRate ?? ''}
                    onToggle={on => setters.advanced({ ...advanced, indexOn: on, indexRate: advanced?.indexRate || '4,5' })}
                    onRateChange={value => setters.advanced({ ...advanced, indexRate: value })}
                  />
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
              </AdvancedOptions>
            </>
          )}

          {formError && <p className="form-error" role="alert">{formError}</p>}
          {solving && <p className="form-status" role="status">Calculando o limite…</p>}
          <div className="form-actions">
            <button className="share-link" type="button" onClick={onCopyLink}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5" />
                <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5" />
              </svg>
              {shareCopied ? 'Link copiado!' : 'Copiar link'}
            </button>
          </div>
          <p className="footnote">Os resultados se atualizam enquanto você digita. Simulação estimativa: tarifas, seguros, correção monetária e impostos só entram se você informar.</p>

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
        </aside>

        <div className={`results${solving ? ' is-solving' : ''}`} aria-busy={solving}>
          {multiCompare && <MultiComparePanel items={multiCompare} onClose={closeMultiCompare} />}
          <div className="print-only print-banner">
            <strong>{BRAND_NAME}</strong>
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
              systems={[scenarioA.system ?? 'price', scenarioB.system ?? 'price']}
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
              sacre={sacreActive}
              income={isInverse ? 0 : incomeValue}
              afterSummary={
                <>
                  {canLinkSimulation(scenario) && <SimulatorLinks state={scenario} />}
                  {!isInverse && result?.noExtras && <InvestPanel result={result} />}
                </>
              }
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
