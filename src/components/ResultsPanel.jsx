import { useCallback, useEffect, useRef } from 'react'
import useChartLib from '../useChartLib'
import { brl, formatInstallmentMonth, monthCashOut, number, percentAa } from '../format'
import { ChartExpandBackdrop, ChartExpandButton, useChartExpand } from './useChartExpand.jsx'
import StartMonthPicker from './StartMonthPicker.jsx'

function cetNote(cost) {
  const contract = percentAa(cost.contractAnnual)
  if (cost.totalCost <= 0) return `Sem seguros ou taxas. Contratada: ${contract}`
  const spread = number.format((cost.cetAnnual - cost.contractAnnual) * 100)
  return `Contratada: ${contract} · +${spread} p.p. por seguros e taxas`
}

export default function ResultsPanel({ result, mode, startMonth, onStartMonthChange, onExport, onExportPdf }) {
  const ChartLib = useChartLib()
  const paymentRef = useRef(null)
  const breakdownRef = useRef(null)
  const paymentChartRef = useRef(null)
  const breakdownChartRef = useRef(null)
  const getPaymentChart = useCallback(() => paymentChartRef.current, [])
  const paymentExpand = useChartExpand(getPaymentChart)

  useEffect(() => {
    if (!result || result.error) return
    if (!ChartLib) return

    if (paymentChartRef.current) paymentChartRef.current.destroy()
    paymentChartRef.current = new ChartLib(paymentRef.current, {
      type: 'line',
      data: {
        labels: result.schedule.map(r => `M${r.month}`),
        datasets: [
          {
            label: 'Parcela regular',
            data: result.schedule.map(r => r.payment),
            borderColor: '#524fa0',
            backgroundColor: 'rgba(82,79,160,.10)',
            fill: true,
            tension: .32,
            pointRadius: 0,
            borderWidth: 2.5,
            yAxisID: 'y'
          },
          {
            label: 'Pagamento extra',
            data: result.schedule.map(r => r.balloon),
            borderColor: '#c38320',
            backgroundColor: 'rgba(195,131,32,.12)',
            fill: false,
            tension: 0,
            pointRadius: 2,
            borderWidth: 1.8,
            yAxisID: 'y'
          },
          {
            label: 'Desembolso total',
            data: result.schedule.map(monthCashOut),
            borderColor: '#0f8a65',
            backgroundColor: 'transparent',
            fill: false,
            tension: .32,
            pointRadius: 0,
            borderDash: [4, 4],
            borderWidth: 2,
            yAxisID: 'y'
          },
          {
            label: 'Saldo devedor',
            data: result.schedule.map(r => r.balance),
            borderColor: '#a7a9b9',
            backgroundColor: 'transparent',
            tension: .25,
            pointRadius: 0,
            borderDash: [5, 5],
            borderWidth: 1.8,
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
          tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${brl.format(ctx.raw)}` } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { maxTicksLimit: 10, font: { size: 10 } } },
          y: {
            position: 'left',
            grid: { color: '#eff0f5' },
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

    if (breakdownChartRef.current) breakdownChartRef.current.destroy()
    breakdownChartRef.current = new ChartLib(breakdownRef.current, {
      type: 'doughnut',
      data: {
        labels: ['Principal', 'Juros', 'Entrada'],
        datasets: [{
          data: [result.principal, result.totalInterest, result.down],
          backgroundColor: ['#524fa0', '#8b85ff', '#d9d8f6'],
          borderWidth: 0,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: ctx => `${ctx.label}: ${brl.format(ctx.raw)}` } }
        }
      }
    })

    return () => {
      paymentChartRef.current?.destroy()
      breakdownChartRef.current?.destroy()
      paymentChartRef.current = null
      breakdownChartRef.current = null
    }
  }, [result, ChartLib])

  if (!result || result.error) {
    return (
      <section className="panel empty">
        <div className="empty-icon">↗</div>
        <h2 className="panel-title">Sua simulação aparecerá aqui</h2>
        <p>Preencha os dados e clique em calcular para visualizar parcelas, juros, extras e evolução do saldo.</p>
      </section>
    )
  }

  const totalPaid = result.down + result.totalRegular + result.totalBalloon
  const termReduced = result.extraEffect === 'term' && result.effectiveMonths < result.months
  const floorMonths = result.schedule.filter(row => row.interestFloorApplied).length
  let inverseNote = null
  if (result.solved === 'principal') {
    inverseNote = `Ajustado para parcela regular máx. ≤ ${brl.format(result.targetPayment)} (quanto financiar).`
  } else if (result.solved === 'down') {
    inverseNote = `Ajustado para parcela regular máx. ≤ ${brl.format(result.targetPayment)} (entrada mínima).`
  }

  return (
    <>
      <section className="panel summary">
        <div className="summary-top">
          <div>
            <h2 className="panel-title">Resumo da simulação</h2>
            <p className="panel-subtitle tight">
              {inverseNote || 'Visão geral do fluxo de pagamento.'}
            </p>
          </div>
          <div className="status">Saldo liquidado</div>
        </div>
        <div className="cards">
          {result.solved === 'down' && (
            <div className="metric">
              <span>Entrada mínima</span>
              <strong>{brl.format(result.down)}</strong>
              <small>Para parcela regular ≤ {brl.format(result.targetPayment)}</small>
            </div>
          )}
          {result.solved === 'principal' && (
            <div className="metric">
              <span>Valor total</span>
              <strong>{brl.format(result.property)}</strong>
              <small>Entrada {brl.format(result.down)} + financiado</small>
            </div>
          )}
          <div className="metric">
            <span>Valor financiado</span>
            <strong>{brl.format(result.principal)}</strong>
            <small>{result.solved === 'down' ? 'Valor − entrada mínima' : 'Após entrada'}</small>
          </div>
          <div className="metric">
            <span>Primeira parcela regular</span>
            <strong>{brl.format(result.schedule[0]?.payment || 0)}</strong>
            <small>{mode === 'growing' ? 'Parcela inicial ajustada' : result.totalCorrection > 0 ? 'SACRE: reajusta a cada 12 meses' : 'Parcela mensal Price'}</small>
          </div>
          <div className="metric">
            <span>Última parcela regular</span>
            <strong>{brl.format(result.schedule[result.schedule.length - 1]?.payment || 0)}</strong>
            <small>Sem considerar pagamento extra</small>
          </div>
          <div className="metric">
            <span>{termReduced ? 'Prazo efetivo' : 'Total pago'}</span>
            <strong>
              {termReduced
                ? `${result.months} → ${result.effectiveMonths} meses`
                : brl.format(totalPaid)}
            </strong>
            <small>{termReduced ? 'Contratado → liquidado' : 'Entrada + parcelas regulares + extras'}</small>
          </div>
          {termReduced && (
            <div className="metric">
              <span>Total pago</span>
              <strong>{brl.format(totalPaid)}</strong>
              <small>Entrada + parcelas regulares + extras</small>
            </div>
          )}
          {result.cost && Number.isFinite(result.cost.cetAnnual) && (
            <div className="metric metric-cet">
              <span>CET (custo efetivo total)</span>
              <strong>{percentAa(result.cost.cetAnnual)}</strong>
              <small>{cetNote(result.cost)}</small>
            </div>
          )}
          {result.cost && result.cost.totalCost > 0 && (
            <div className="metric">
              <span>Seguros e taxas</span>
              <strong>{brl.format(result.cost.totalCost)}</strong>
              <small>Iniciais, MIP, DFI e administração</small>
            </div>
          )}
          {result.totalCorrection > 0 && (
            <div className="metric">
              <span>Correção TR acumulada</span>
              <strong>{brl.format(result.totalCorrection)}</strong>
              <small>Incorporada ao saldo mês a mês</small>
            </div>
          )}
        </div>
        {result.curveFloorApplied && (
          <div className="curve-warning" role="status">
            <strong>Curva ajustada pelo piso de juros</strong>
            <span>
              {floorMonths === 1
                ? 'Em 1 mês, a parcela regular foi elevada até o valor dos juros para impedir amortização negativa.'
                : `Em ${floorMonths} meses, a parcela regular foi elevada até o valor dos juros para impedir amortização negativa.`}
            </span>
          </div>
        )}
      </section>

      <div className="visual-grid">
        {paymentExpand.expanded && <ChartExpandBackdrop onClose={paymentExpand.close} />}
        <section
          className={`panel chart-card${paymentExpand.expanded ? ' is-expanded' : ''}`}
          role={paymentExpand.expanded ? 'dialog' : undefined}
          aria-modal={paymentExpand.expanded || undefined}
          aria-labelledby={paymentExpand.expanded ? paymentExpand.titleId : undefined}
          ref={paymentExpand.dialogRef}
        >
          <div className="chart-card-head">
            <div>
              <h2 id={paymentExpand.titleId} className="panel-title">Evolução dos desembolsos</h2>
              <p className="panel-subtitle tight">Parcela regular, extra, total mensal e saldo devedor.</p>
            </div>
            <ChartExpandButton onClick={paymentExpand.toggle} expanded={paymentExpand.expanded} />
          </div>
          <div className="chart-wrap">
            <canvas ref={paymentRef} />
          </div>
        </section>
        <section className="panel breakdown">
          <h2 className="panel-title">Composição do pagamento</h2>
          <p className="panel-subtitle">Composição do valor total pago.</p>
          <div className="donut-wrap"><canvas ref={breakdownRef} /></div>
          <div className="legend">
            <div className="legend-line"><span>Principal financiado</span><strong>{brl.format(result.principal)}</strong></div>
            <div className="legend-line"><span>Juros</span><strong>{brl.format(result.totalInterest)}</strong></div>
            <div className="legend-line"><span>Entrada</span><strong>{brl.format(result.down)}</strong></div>
          </div>
        </section>
      </div>

      <section className="panel table-card">
        <div className="table-head">
          <div>
            <h2 className="panel-title">Tabela de amortização</h2>
            <p className="panel-subtitle tight">Detalhamento mês a mês.</p>
          </div>
          <div className="table-actions">
            <StartMonthPicker value={startMonth} onChange={onStartMonthChange} />
            <button type="button" onClick={onExport}>Exportar CSV</button>
            {onExportPdf && <button type="button" onClick={onExportPdf}>Exportar PDF</button>}
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <caption className="sr-only">Tabela de amortização mês a mês</caption>
            <thead>
              <tr>
                <th scope="col">Mês</th>
                <th scope="col">Parcela regular</th>
                <th scope="col">Juros</th>
                <th scope="col">Amortização</th>
                <th scope="col">Extra</th>
                <th scope="col">Desembolso total</th>
                {result.totalCorrection > 0 && <th scope="col">Correção TR</th>}
                <th scope="col">Saldo</th>
              </tr>
            </thead>
            <tbody>
              {result.schedule.map(row => (
                <tr
                  key={row.month}
                  className={[
                    row.balloon > 0 ? 'balloon-row' : '',
                    row.interestFloorApplied ? 'interest-floor-row' : ''
                  ].filter(Boolean).join(' ') || undefined}
                >
                  <th scope="row">
                    {row.month}
                    {row.balloon > 0 && <span className="badge-balloon">EXTRA</span>}
                    {row.interestFloorApplied && <span className="badge-floor">PISO DE JUROS</span>}
                    <span className="month-cal">{formatInstallmentMonth(startMonth, row.month)}</span>
                  </th>
                  <td>{brl.format(row.payment)}</td>
                  <td>{brl.format(row.interest)}</td>
                  <td>{brl.format(row.amortization)}</td>
                  <td>{brl.format(row.balloon)}</td>
                  <td className="month-total">{brl.format(monthCashOut(row))}</td>
                  {result.totalCorrection > 0 && <td>{brl.format(row.correction || 0)}</td>}
                  <td>{brl.format(row.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
