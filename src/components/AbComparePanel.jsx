import { useCallback, useEffect, useRef } from 'react'
import useChartLib from '../useChartLib'
import { applyChartDefaults, useColorScheme, withAlpha } from '../chartTheme'
import { brl, formatInstallmentMonth, monthCashOut } from '../format'
import { ChartExpandBackdrop, ChartExpandButton, useChartExpand } from './useChartExpand.jsx'
import CompareMetricsTable from './CompareMetricsTable'
import StartMonthPicker from './StartMonthPicker.jsx'
import { labelChart } from '../chartA11y'
import { totalOutlay } from '../installment'

// Tudo o que sai do bolso, com os seguros e taxas de cada proposta.
const totalPaid = totalOutlay

function effectiveMonths(result) {
  return result.extraEffect === 'term' && result.effectiveMonths < result.months ? result.effectiveMonths : result.months
}

function prazoLabel(result) {
  if (result.extraEffect === 'term' && result.effectiveMonths < result.months) {
    return `${result.months} → ${result.effectiveMonths} meses`
  }
  return `${result.months}×`
}

const SYSTEM_LABEL = { price: 'Price', sac: 'SAC' }

export default function AbComparePanel({ a, b, systems = ['price', 'price'], startMonth, onStartMonthChange, onExport, onExportPdf }) {
  const ChartLib = useChartLib()
  const scheme = useColorScheme()
  const chartRef = useRef(null)
  const chartInstance = useRef(null)
  const getChart = useCallback(() => chartInstance.current, [])
  const expand = useChartExpand(getChart)

  useEffect(() => {
    if (!a?.schedule || !b?.schedule) return
    if (!ChartLib) return
    const t = applyChartDefaults(ChartLib)

    if (chartInstance.current) chartInstance.current.destroy()

    const len = Math.max(a.schedule.length, b.schedule.length)

    const labels = Array.from({ length: len }, (_, i) => `M${i + 1}`)
    const series = (schedule, pick) =>
      Array.from({ length: len }, (_, i) => {
        const row = schedule[i]
        return row ? pick(row) : null
      })

    chartInstance.current = new ChartLib(chartRef.current, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Desembolso total A',
            data: series(a.schedule, monthCashOut),
            borderColor: t.primary,
            backgroundColor: withAlpha(t.primary, 0.08),
            fill: false,
            tension: .32,
            pointRadius: 0,
            borderWidth: 2.5,
            spanGaps: false,
            yAxisID: 'y'
          },
          {
            label: 'Desembolso total B',
            data: series(b.schedule, monthCashOut),
            borderColor: t.b,
            backgroundColor: withAlpha(t.b, 0.08),
            fill: false,
            tension: .32,
            pointRadius: 0,
            borderWidth: 2.5,
            spanGaps: false,
            yAxisID: 'y'
          },
          {
            label: 'Saldo A',
            data: series(a.schedule, r => r.balance),
            borderColor: t.balance,
            backgroundColor: 'transparent',
            tension: .25,
            pointRadius: 0,
            borderDash: [5, 5],
            borderWidth: 1.6,
            spanGaps: false,
            yAxisID: 'y1'
          },
          {
            label: 'Saldo B',
            data: series(b.schedule, r => r.balance),
            borderColor: t.bSoft,
            backgroundColor: 'transparent',
            tension: .25,
            pointRadius: 0,
            borderDash: [5, 5],
            borderWidth: 1.6,
            spanGaps: false,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { labels: { usePointStyle: true, boxWidth: 8, font: { family: 'Inter', size: 11 } } },
          tooltip: {
            callbacks: {
              label: ctx => {
                if (ctx.raw == null || Number.isNaN(ctx.raw)) return `${ctx.dataset.label}: —`
                return `${ctx.dataset.label}: ${brl.format(ctx.raw)}`
              }
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { maxTicksLimit: 10, font: { size: 10 } } },
          y: {
            position: 'left',
            grid: { color: t.grid },
            ticks: { callback: v => 'R$ ' + Math.round(v / 1000) + 'k', font: { size: 10 } }
          },
          y1: {
            position: 'right',
            grid: { drawOnChartArea: false },
            ticks: { callback: v => 'R$ ' + Math.round(v / 1000) + 'k', font: { size: 10 } }
          }
        }
      }
    })

    labelChart(chartRef.current, 'Evolução lado a lado: propostas A e B', chartInstance.current)

    return () => {
      chartInstance.current?.destroy()
      chartInstance.current = null
    }
  }, [a, b, ChartLib, scheme])

  if (!a || !b || a.error || b.error) {
    return (
      <section className="panel empty">
        <div className="empty-icon">↗</div>
        <h2 className="panel-title">Sua comparação A vs B aparecerá aqui</h2>
        <p>Ajuste taxa, prazo, entrada e extras de cada proposta; o resultado se atualiza sozinho.</p>
      </section>
    )
  }

  const interestDelta = a.totalInterest - b.totalInterest
  const bSavesInterest = interestDelta >= 0
  const paymentA = a.schedule[0]?.payment || 0
  const paymentB = b.schedule[0]?.payment || 0
  const paymentDelta = paymentA - paymentB
  const aPaid = totalPaid(a)
  const bPaid = totalPaid(b)
  const len = Math.max(a.schedule.length, b.schedule.length)
  const metricRows = [
    { label: 'Entrada', values: [a.down, b.down] },
    { label: 'Valor financiado', values: [a.principal, b.principal] },
    { label: '1ª parcela', values: [paymentA, paymentB], better: 'lower' },
    { label: 'Última parcela', values: [a.schedule.at(-1)?.payment || 0, b.schedule.at(-1)?.payment || 0], better: 'lower' },
    { label: 'Prazo', kind: 'months', values: [effectiveMonths(a), effectiveMonths(b)], better: 'lower' },
    { label: 'Total de juros', values: [a.totalInterest, b.totalInterest], better: 'lower' },
    ...(Number.isFinite(a.cost?.cetAnnual) && Number.isFinite(b.cost?.cetAnnual)
      ? [{ label: 'CET', kind: 'pct', values: [a.cost.cetAnnual, b.cost.cetAnnual], better: 'lower' }]
      : []),
    { label: 'Total pago', values: [aPaid, bPaid], better: 'lower' }
  ]
  return (
    <>
      <section className="panel compare-verdict">
        <div className="compare-verdict-copy">
          <p className="compare-eyebrow">A vs B · A em {SYSTEM_LABEL[systems[0]] ?? 'Price'}, B em {SYSTEM_LABEL[systems[1]] ?? 'Price'}</p>
          <h2 className="panel-title">
            {bSavesInterest
              ? <>B economiza <span className="compare-save">{brl.format(interestDelta)}</span> em juros</>
              : <>A economiza <span className="compare-save">{brl.format(-interestDelta)}</span> em juros</>}
          </h2>
          <p className="panel-subtitle tight">
            {paymentDelta === 0
              ? '1ª parcela igual nos dois cenários.'
              : paymentDelta > 0
                ? <>1ª parcela de B é <span className="compare-save">{brl.format(paymentDelta)}</span> menor que A.</>
                : <>1ª parcela de A é <span className="compare-save">{brl.format(-paymentDelta)}</span> menor que B.</>}
          </p>
        </div>
        <div className="compare-totals">
          <div className="compare-total price">
            <span>Total pago A</span>
            <strong>{brl.format(aPaid)}</strong>
            <small>Juros {brl.format(a.totalInterest)}</small>
          </div>
          <div className="compare-total sac">
            <span>Total pago B</span>
            <strong>{brl.format(bPaid)}</strong>
            <small>Juros {brl.format(b.totalInterest)}</small>
          </div>
        </div>
      </section>

      <section className="panel compare-side">
        <h3 className="panel-title">Lado a lado</h3>
        <p className="panel-subtitle tight">
          A: {prazoLabel(a)} · {brl.format(a.down)} de entrada. B: {prazoLabel(b)} · {brl.format(b.down)} de entrada. Em verde, o melhor de cada linha.
        </p>
        <CompareMetricsTable
          caption="Indicadores dos cenários A e B"
          columns={[
            { title: 'Cenário A', short: 'A', className: 'col-a' },
            { title: 'Cenário B', short: 'B', className: 'col-b' }
          ]}
          rows={metricRows}
        />
      </section>

      {expand.expanded && <ChartExpandBackdrop onClose={expand.close} />}
      <section
        className={`panel chart-card${expand.expanded ? ' is-expanded' : ''}`}
        role={expand.expanded ? 'dialog' : undefined}
        aria-modal={expand.expanded || undefined}
        aria-labelledby={expand.expanded ? expand.titleId : undefined}
        ref={expand.dialogRef}
      >
        <div className="chart-card-head">
          <div>
            <h2 id={expand.titleId} className="panel-title">Evolução lado a lado</h2>
            <p className="panel-subtitle tight">Desembolso total e saldo devedor — A vs B.</p>
          </div>
          <ChartExpandButton onClick={expand.toggle} expanded={expand.expanded} />
        </div>
        <div className="chart-wrap">
          <canvas ref={chartRef} role="img" aria-label="Evolução lado a lado: propostas A e B" />
        </div>
      </section>

      <section className="panel table-card">
        <div className="table-head">
          <div>
            <h2 className="panel-title">Tabela comparativa</h2>
            <p className="panel-subtitle tight">Deltas calculados como B menos A.</p>
          </div>
          <div className="table-actions">
            <StartMonthPicker value={startMonth} onChange={onStartMonthChange} />
            <button type="button" onClick={onExport}>Exportar CSV</button>
            {onExportPdf && <button type="button" onClick={onExportPdf}>Exportar PDF</button>}
          </div>
        </div>
        <div className="table-scroll">
          <table className="compare-table">
            <caption className="sr-only">Tabela comparativa mês a mês: cenário A e cenário B</caption>
            <thead>
              <tr>
                <th scope="col">Mês</th>
                <th scope="col">Regular A</th>
                <th scope="col">Regular B</th>
                <th scope="col">Δ regular</th>
                <th scope="col">Total A</th>
                <th scope="col">Total B</th>
                <th scope="col">Δ total no mês</th>
                <th scope="col">Saldo A</th>
                <th scope="col">Saldo B</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: len }, (_, i) => {
                const rowA = a.schedule[i]
                const rowB = b.schedule[i]
                const month = (rowA ?? rowB).month
                const regularDelta = (rowB?.payment || 0) - (rowA?.payment || 0)
                const totalDelta =
                  (rowB ? monthCashOut(rowB) : 0) - (rowA ? monthCashOut(rowA) : 0)
                const extra = (rowA?.balloon || 0) > 0 || (rowB?.balloon || 0) > 0
                const regularDeltaClass = regularDelta > 0
                  ? 'delta-pos'
                  : regularDelta < 0 ? 'delta-neg' : undefined
                const totalDeltaClass = totalDelta > 0
                  ? 'delta-pos'
                  : totalDelta < 0 ? 'delta-neg' : undefined
                const regularDeltaLabel = regularDelta === 0
                  ? '—'
                  : `${regularDelta > 0 ? '+' : ''}${brl.format(regularDelta)}`
                const totalDeltaLabel = totalDelta === 0
                  ? '—'
                  : `${totalDelta > 0 ? '+' : ''}${brl.format(totalDelta)}`
                return (
                  <tr key={month} className={extra ? 'balloon-row' : undefined}>
                    <th scope="row">
                      {month}
                      {extra && <span className="badge-balloon">EXTRA</span>}
                      <span className="month-cal">{formatInstallmentMonth(startMonth, month)}</span>
                    </th>
                    <td>{rowA ? brl.format(rowA.payment) : '—'}</td>
                    <td>{rowB ? brl.format(rowB.payment) : '—'}</td>
                    <td className={regularDeltaClass}>{regularDeltaLabel}</td>
                    <td>{rowA ? brl.format(monthCashOut(rowA)) : '—'}</td>
                    <td>{rowB ? brl.format(monthCashOut(rowB)) : '—'}</td>
                    <td className={totalDeltaClass}>{totalDeltaLabel}</td>
                    <td>{rowA ? brl.format(rowA.balance) : '—'}</td>
                    <td>{rowB ? brl.format(rowB.balance) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
