import { useEffect, useId, useState } from 'react'
import FinancingFields from './FinancingFields'
import { SiteFooter } from './SiteMeta'
import { brl } from '../format'
import { decodeCollection, encodeCollection } from '../pageLinks'
import { replacePageQuery } from '../pageUrl'
import {
  PRORATA_HELP,
  PRORATA_OPTIONS,
  formatIsoBr,
  parseIntegerInput,
  parsePercentInput,
  readFinancing
} from '../calcShared'
import { contractInstallments } from '../engine/contract'
import {
  calculateCollection,
  FINE_CONSUMER_LIMIT_PCT
} from '../engine/collection'


function FineWarning({ role = 'status' }) {
  return (
    <div className="curve-warning fine-warning" role={role}>
      <strong>Multa acima de {FINE_CONSUMER_LIMIT_PCT}%</strong>
      <span>
        O CDC (art. 52, §1º) limita a multa moratória a {FINE_CONSUMER_LIMIT_PCT}% em contratos de consumo.
        O cálculo não foi bloqueado: confira o contrato antes de cobrar.
      </span>
    </div>
  )
}

export default function CollectionPage() {
  const [initial] = useState(() => decodeCollection(window.location.search))
  const [fin, setFin] = useState(initial.fin)
  const [calcDate, setCalcDate] = useState(initial.calcDate)
  const [noticeDate, setNoticeDate] = useState(initial.noticeDate)
  const [finePct, setFinePct] = useState(initial.finePct)
  const [moraPct, setMoraPct] = useState(initial.moraPct)
  const [unpaid, setUnpaid] = useState(initial.unpaid)
  const [proRata, setProRata] = useState(initial.proRata)
  const [minOverdue, setMinOverdue] = useState(initial.minOverdue)
  const [noticeRule, setNoticeRule] = useState(initial.noticeRule)
  const [moraDays, setMoraDays] = useState(initial.moraDays)
  const calcId = useId()
  const noticeId = useId()
  const fineId = useId()
  const moraId = useId()
  const minOverdueId = useId()
  const noticeRuleId = useId()
  const moraDaysId = useId()
  const proRataLabelId = useId()
  const overdueLabelId = useId()

  const fineValue = parsePercentInput(finePct)

  const patchFin = patch => setFin(prev => ({ ...prev, ...patch }))

  useEffect(() => {
    const state = { fin, calcDate, noticeDate, finePct, moraPct, unpaid, proRata, minOverdue, noticeRule, moraDays }
    const timer = setTimeout(() => replacePageQuery(encodeCollection(state)), 300)
    return () => clearTimeout(timer)
  }, [fin, calcDate, noticeDate, finePct, moraPct, unpaid, proRata, minOverdue, noticeRule, moraDays])

  const terms = readFinancing(fin)
  const schedule = terms.error || !calcDate
    ? null
    : contractInstallments({ ...terms, dateIso: calcDate })
  const dueRows = schedule && !schedule.error ? schedule.rows.filter(row => row.due) : []

  let result
  if (terms.error) result = { error: terms.error }
  else if (!calcDate) result = { error: 'Informe a data do cálculo.' }
  else {
    result = calculateCollection({
      ...terms,
      calcDateIso: calcDate,
      noticeDateIso: noticeDate || null,
      overdue: dueRows.map(row => ({ month: row.month, paid: !unpaid.includes(row.month) })),
      finePct: fineValue,
      moraMonthlyPct: parsePercentInput(moraPct),
      proRata,
      minOverdue: parseIntegerInput(minOverdue),
      noticeDays: parseIntegerInput(noticeRule),
      moraDaysPerMonth: Number(moraDays)
    })
  }

  const toggleUnpaid = month => {
    setUnpaid(prev => (prev.includes(month) ? prev.filter(item => item !== month) : [...prev, month]))
  }

  const ready = !result.error

  return (
    <main className="page">
      <header className="page-head">
        <h1>Cobrança e vencimento antecipado</h1>
        <p className="page-lead">Calcule o total exigível do saldo após parcelas vencidas e não pagas, com o abatimento dos juros futuros e os encargos.</p>
      </header>

      <section className="workspace">
        <aside className="panel form-panel">
          <h2 className="step-title"><span className="step-num" aria-hidden="true">1</span>Contrato</h2>
          <p className="panel-subtitle">Dados do financiamento em cobrança.</p>

          <FinancingFields value={fin} onChange={patchFin} />

          <h2 className="step-title"><span className="step-num" aria-hidden="true">2</span>Datas e requisitos</h2>
          <p className="panel-subtitle">Quando o saldo é cobrado e o que a lei exige antes.</p>

          <div className="field">
            <label htmlFor={calcId}>Data do cálculo</label>
            <input id={calcId} type="date" value={calcDate} onChange={e => setCalcDate(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor={noticeId}>Data da notificação</label>
            <input id={noticeId} type="date" value={noticeDate} onChange={e => setNoticeDate(e.target.value)} />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor={minOverdueId}>Mínimo de vencidas</label>
              <input
                id={minOverdueId}
                type="number"
                min="1"
                inputMode="numeric"
                value={minOverdue}
                onChange={e => setMinOverdue(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor={noticeRuleId}>Prazo de notificação</label>
              <div className="input-wrap">
                <input
                  id={noticeRuleId}
                  type="number"
                  min="0"
                  inputMode="numeric"
                  className="has-suffix"
                  value={noticeRule}
                  onChange={e => setNoticeRule(e.target.value)}
                />
                <span className="suffix">dias</span>
              </div>
            </div>
          </div>
          <p className="footnote">Requisitos checados para o vencimento antecipado. Informativos: o cálculo sai mesmo se não forem atendidos.</p>

          <h2 className="step-title"><span className="step-num" aria-hidden="true">3</span>Encargos</h2>
          <p className="panel-subtitle">Multa, juros de mora e pró-rata.</p>

          <div className="field-row">
            <div className="field">
              <label htmlFor={fineId}>Multa</label>
              <div className="input-wrap">
                <input
                  id={fineId}
                  inputMode="decimal"
                  value={finePct}
                  placeholder="0"
                  className="has-suffix"
                  onChange={e => setFinePct(e.target.value.replace(/[^0-9.,]/g, ''))}
                />
                <span className="suffix">%</span>
              </div>
              {fineValue > FINE_CONSUMER_LIMIT_PCT && <FineWarning />}
            </div>
            <div className="field">
              <label htmlFor={moraId}>Juros de mora</label>
              <div className="input-wrap">
                <input
                  id={moraId}
                  inputMode="decimal"
                  value={moraPct}
                  placeholder="0"
                  className="has-suffix"
                  onChange={e => setMoraPct(e.target.value.replace(/[^0-9.,]/g, ''))}
                />
                <span className="suffix">% a.m.</span>
              </div>
            </div>
          </div>
          <div className="field">
            <label htmlFor={moraDaysId}>Dias por mês na mora</label>
            <input
              id={moraDaysId}
              type="number"
              min="1"
              inputMode="numeric"
              value={moraDays}
              onChange={e => setMoraDays(e.target.value)}
            />
            <p className="footnote">Mora pro-rata: taxa mensal × dias de atraso / dias por mês. Multa incide sobre as vencidas não pagas.</p>
          </div>

          <div className="field">
            <span className="field-label" id={proRataLabelId}>Pró-rata dos juros</span>
            <div className="segmented" role="group" aria-labelledby={proRataLabelId}>
              {PRORATA_OPTIONS.map(option => (
                <button
                  key={option.id}
                  type="button"
                  className={proRata === option.id ? 'active' : ''}
                  aria-pressed={proRata === option.id}
                  onClick={() => setProRata(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="footnote">{PRORATA_HELP[proRata]}</p>
          </div>

          {schedule && !schedule.error && (
            <div className="field">
              <span className="field-label" id={overdueLabelId}>Parcelas vencidas até a data</span>
              <div className="inst-list" role="group" aria-labelledby={overdueLabelId}>
                {dueRows.length === 0 && <p className="footnote">Nenhuma parcela venceu até a data.</p>}
                {dueRows.map(row => {
                  const isUnpaid = unpaid.includes(row.month)
                  return (
                    <div key={row.month} className="inst-row">
                      <span className="inst-number">{row.month}ª</span>
                      <span className="inst-date">{formatIsoBr(row.dueIso)}</span>
                      <span className="inst-amount">{brl.format(row.payment)}</span>
                      <label className={`inst-status${isUnpaid ? ' overdue' : ' paid'}`}>
                        <input type="checkbox" checked={!isUnpaid} onChange={() => toggleUnpaid(row.month)} />
                        {isUnpaid ? 'Em atraso' : 'Paga'}
                      </label>
                    </div>
                  )
                })}
              </div>
              <p className="footnote">Desmarque as parcelas que não foram pagas.</p>
            </div>
          )}

          {result.error && <p className="form-error" role="alert">{result.error}</p>}
          <p className="footnote">Simulação estimativa, para conferência do cálculo. Não substitui análise jurídica nem a notificação formal do vencimento antecipado.</p>
        </aside>

        <div className="results">
          {!ready ? (
            <section className="panel empty">
              <div className="empty-icon">↗</div>
              <h2 className="panel-title">O total exigível aparecerá aqui</h2>
              <p>Preencha o contrato, a data do cálculo e marque as parcelas em atraso.</p>
            </section>
          ) : (
            <CollectionResults result={result} />
          )}
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}

function CollectionResults({ result }) {
  const { checks, unpaid, future, balance, abated, charges, demand, rules, warnings } = result
  const unpaidNominal = unpaid.reduce((total, item) => total + item.nominal, 0)

  return (
    <>
      <section className="panel summary">
        <div className="summary-top">
          <div>
            <h2 className="panel-title">Total exigível</h2>
            <p className="panel-subtitle tight">
              {checks.eligible
                ? 'Requisitos atendidos para declarar o vencimento antecipado.'
                : 'Requisitos pendentes: o valor é calculado, mas a declaração ainda não está apta.'}
            </p>
          </div>
          <div className={`status${checks.eligible ? '' : ' status-pending'}`}>
            {checks.eligible ? 'Apto' : 'Pendente'}
          </div>
        </div>

        <ul className="check-list">
          <li className={checks.overdueOk ? 'ok' : 'fail'}>
            <span aria-hidden="true">{checks.overdueOk ? '✓' : '✗'}</span>
            {`Parcelas vencidas e não pagas: ${checks.overdueCount} (mínimo ${rules.minOverdue})`}
          </li>
          <li className={checks.noticeOk ? 'ok' : 'fail'}>
            <span aria-hidden="true">{checks.noticeOk ? '✓' : '✗'}</span>
            {checks.noticeDays == null
              ? 'Notificação: informe a data da notificação'
              : `Notificação: ${checks.noticeDays} dias corridos antes do cálculo (mínimo ${rules.noticeDays})`}
          </li>
        </ul>

        {warnings.fineAboveConsumerLimit && <FineWarning role="alert" />}

        <div className="cards">
          <div className="metric">
            <span>Saldo devedor na data</span>
            <strong>{brl.format(balance)}</strong>
            <small>Vencidas não pagas + parcelas a vencer</small>
          </div>
          <div className="metric">
            <span>Juros futuros abatidos</span>
            <strong>− {brl.format(abated)}</strong>
            <small>Juros que ainda não incorreram</small>
          </div>
          <div className="metric">
            <span>Encargos moratórios</span>
            <strong>+ {brl.format(charges.total)}</strong>
            <small>Multa {brl.format(charges.fine)} · mora {brl.format(charges.mora)}</small>
          </div>
          <div className="metric metric-cet">
            <span>Total exigível</span>
            <strong>{brl.format(demand)}</strong>
            <small>Saldo − juros abatidos + encargos</small>
          </div>
        </div>
      </section>

      <section className="panel memo-card">
        <h2 className="panel-title">Memória de cálculo</h2>
        <p className="panel-subtitle tight">Cada linha do total exigível.</p>
        <div className="table-scroll">
          <table className="memo-table">
            <caption className="sr-only">Memória de cálculo do total exigível</caption>
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col">Referência</th>
                <th scope="col">Valor</th>
              </tr>
            </thead>
            <tbody>
              {unpaid.map(item => (
                <tr key={item.month}>
                  <th scope="row">Parcela {item.month}ª vencida e não paga</th>
                  <td>{formatIsoBr(item.dueIso)} · {item.daysLate} dias de atraso</td>
                  <td>{brl.format(item.nominal)}</td>
                </tr>
              ))}
              {unpaid.map(item => (
                <tr key={`mora-${item.month}`}>
                  <th scope="row">Mora da parcela {item.month}ª</th>
                  <td>pro-rata por dias / 30</td>
                  <td>{brl.format(item.mora)}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">Multa sobre vencidas</th>
                <td>{brl.format(unpaidNominal)} de base</td>
                <td>{brl.format(charges.fine)}</td>
              </tr>
              <tr>
                <th scope="row">Parcelas a vencer (valor nominal)</th>
                <td>
                  {future.installments
                    ? `${future.installments} parcela(s), de ${formatIsoBr(future.firstDueIso)} a ${formatIsoBr(future.lastDueIso)}`
                    : 'Nenhuma'}
                </td>
                <td>{brl.format(future.nominal)}</td>
              </tr>
              <tr className="memo-subtotal">
                <th scope="row">Saldo devedor na data</th>
                <td>vencidas + a vencer</td>
                <td>{brl.format(balance)}</td>
              </tr>
              <tr>
                <th scope="row">Juros futuros abatidos</th>
                <td>a vencer nominal − valor presente à taxa do contrato ({result.proRata === 'parcelas' ? 'pró-rata por parcelas' : 'pró-rata por dias'})</td>
                <td>− {brl.format(abated)}</td>
              </tr>
              <tr>
                <th scope="row">Encargos moratórios</th>
                <td>multa + mora ({rules.moraDaysPerMonth} dias por mês)</td>
                <td>+ {brl.format(charges.total)}</td>
              </tr>
              <tr className="memo-total">
                <th scope="row">Total exigível</th>
                <td>saldo − juros abatidos + encargos</td>
                <td>{brl.format(demand)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

    </>
  )
}
