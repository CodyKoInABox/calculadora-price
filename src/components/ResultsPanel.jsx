import IncomeCommitment from './IncomeCommitment'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import useChartLib from '../useChartLib'
import { applyChartDefaults, useColorScheme, withAlpha } from '../chartTheme'
import { brl, formatInstallmentMonth, monthCashOut, number, percentAa } from '../format'
import { ChartExpandBackdrop, ChartExpandButton, useChartExpand } from './useChartExpand.jsx'
import StartMonthPicker from './StartMonthPicker.jsx'
import { installmentAt, totalOutlay } from '../installment'
import { labelChart } from '../chartA11y'

// Sem seguros, taxas nem IOF o CET é só a taxa de juros anualizada: mostrar "CET" seria repetir a taxa.
const hasCostItems = cost => cost.totalCost > 0 || (cost.withheld || 0) > 0

function cetNote(cost) {
  const contract = percentAa(cost.contractAnnual)
  const spread = number.format((cost.cetAnnual - cost.contractAnnual) * 100)
  return `Contratada: ${contract} · +${spread} p.p. por seguros, taxas e IOF`
}

function chargesBreakdown(item) {
  const parts = [`Prestação ${brl.format(item.base)}`]
  if (item.mip > 0) parts.push(`seguro MIP ${brl.format(item.mip)}`)
  if (item.dfi > 0) parts.push(`seguro DFI ${brl.format(item.dfi)}`)
  if (item.admin > 0) parts.push(`taxa de adm. ${brl.format(item.admin)}`)
  return `${parts.join(' + ')} (1º mês)`
}

export default function ResultsPanel({ result, mode, afterSummary = null, sacre = false, income = 0, startMonth, onStartMonthChange, onExport, onExportPdf }) {
  const ChartLib = useChartLib()
  const scheme = useColorScheme()
  const summaryTitleId = useId()
  const paymentRef = useRef(null)
  const breakdownRef = useRef(null)
  const paymentChartRef = useRef(null)
  const breakdownChartRef = useRef(null)
  const summaryRef = useRef(null)
  const [summaryBelow, setSummaryBelow] = useState(false)
  const getPaymentChart = useCallback(() => paymentChartRef.current, [])
  const paymentExpand = useChartExpand(getPaymentChart)

  useEffect(() => {
    if (!result || result.error) return
    if (!ChartLib) return
    const t = applyChartDefaults(ChartLib)

    if (paymentChartRef.current) paymentChartRef.current.destroy()
    paymentChartRef.current = new ChartLib(paymentRef.current, {
      type: 'line',
      data: {
        labels: result.schedule.map(r => `M${r.month}`),
        datasets: [
          {
            label: 'Parcela regular',
            data: result.schedule.map(r => r.payment),
            borderColor: t.primary,
            backgroundColor: withAlpha(t.primary, 0.1),
            fill: true,
            tension: .32,
            pointRadius: 0,
            borderWidth: 2.5,
            yAxisID: 'y'
          },
          {
            label: 'Pagamento extra',
            data: result.schedule.map(r => r.balloon),
            borderColor: t.extra,
            backgroundColor: withAlpha(t.extra, 0.12),
            fill: false,
            tension: 0,
            pointRadius: 2,
            borderWidth: 1.8,
            yAxisID: 'y'
          },
          {
            label: 'Desembolso total',
            data: result.schedule.map(monthCashOut),
            borderColor: t.total,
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
            borderColor: t.balance,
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

    labelChart(paymentRef.current, 'Evolução dos desembolsos', paymentChartRef.current)

    if (breakdownChartRef.current) breakdownChartRef.current.destroy()
    breakdownChartRef.current = new ChartLib(breakdownRef.current, {
      type: 'doughnut',
      data: {
        labels: ['Principal', 'Juros', 'Entrada'],
        datasets: [{
          data: [result.principal, result.totalInterest, result.down],
          backgroundColor: [t.primary, t.extra, t.primarySoft],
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

    labelChart(breakdownRef.current, 'Composição do pagamento', breakdownChartRef.current)

    return () => {
      paymentChartRef.current?.destroy()
      breakdownChartRef.current?.destroy()
      paymentChartRef.current = null
      breakdownChartRef.current = null
    }
  }, [result, ChartLib, scheme])

  const hasResult = Boolean(result && !result.error)
  useEffect(() => {
    const el = summaryRef.current
    if (!hasResult || !el || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(([entry]) => {
      setSummaryBelow(!entry.isIntersecting && entry.boundingClientRect.top > 0)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasResult])

  if (!result || result.error) {
    return (
      <section className="panel empty">
        <div className="empty-icon">↗</div>
        <h2 className="panel-title">Sua simulação aparecerá aqui</h2>
        <p>Preencha os dados: parcelas, juros, extras e evolução do saldo aparecem aqui na hora.</p>
      </section>
    )
  }

  const totalPaid = totalOutlay(result)
  const hasCostTotal = (result.cost?.totalCost || 0) > 0
  const termReduced = result.extraEffect === 'term' && result.effectiveMonths < result.months
  const floorMonths = result.schedule.filter(row => row.interestFloorApplied).length
  // Parcela que a pessoa paga de fato: prestação + seguros (MIP/DFI) + taxa de administração.
  const firstInstallment = installmentAt(result, 0)
  const lastInstallment = installmentAt(result, result.schedule.length - 1)
  const firstPayment = firstInstallment?.total || 0
  const lastPayment = lastInstallment?.total || 0
  const hasCharges = (firstInstallment?.charges || 0) > 0 || (lastInstallment?.charges || 0) > 0
  const paymentVaries = mode === 'growing' || result.totalCorrection > 0 || Math.abs(firstPayment - lastPayment) >= 0.05
  const termLabel = termReduced
    ? `${result.effectiveMonths} meses (era ${result.months})`
    : `${result.months} meses`
  const corrected = result.totalCorrection > 0
  const systemLabel = mode === 'growing' ? 'curva livre' : mode === 'sac' ? (corrected ? 'SAC + correção' : 'SAC') : corrected ? (sacre ? 'SACRE' : 'Price + correção') : 'Tabela Price'
  const paymentValue = paymentVaries
    ? `${brl.format(firstPayment)} → ${brl.format(lastPayment)}`
    : brl.format(firstPayment)
  const interestShare = result.principal > 0 ? number.format((result.totalInterest / result.principal) * 100) : null

  let hero
  if (result.solved === 'principal') {
    hero = {
      label: 'Você pode comprar um bem de até',
      value: brl.format(result.property),
      sub: `Com parcela regular de até ${brl.format(result.targetPayment)} em ${termLabel}`
    }
  } else if (result.solved === 'down') {
    hero = {
      label: 'Entrada mínima',
      value: brl.format(result.down),
      sub: `Para parcela regular de até ${brl.format(result.targetPayment)} em ${termLabel}`
    }
  } else {
    hero = {
      label: paymentVaries ? 'Primeira parcela' : 'Parcela mensal',
      value: brl.format(firstPayment),
      sub: paymentVaries
        ? `Última: ${brl.format(lastPayment)} · ${termLabel} · ${systemLabel}`
        : `${termLabel} · ${systemLabel}`,
      breakdown: hasCharges ? chargesBreakdown(firstInstallment) : null
    }
  }

  const stats = []
  if (result.solved) stats.push({ label: 'Parcela', value: paymentValue })
  stats.push({ label: 'Total pago', value: brl.format(totalPaid), note: hasCostTotal ? 'Entrada + parcelas + extras + seguros e taxas' : 'Entrada + parcelas + extras' })
  stats.push({
    label: 'Juros totais',
    value: brl.format(result.totalInterest),
    note: interestShare ? `${interestShare}% do valor financiado` : undefined
  })
  if (result.cost && Number.isFinite(result.cost.cetAnnual)) {
    if (hasCostItems(result.cost)) {
      stats.push({ label: 'CET', value: percentAa(result.cost.cetAnnual), note: cetNote(result.cost), accent: true })
    } else {
      stats.push({
        label: 'Taxa ao ano',
        value: percentAa(result.cost.contractAnnual),
        note: 'Sem seguros nem taxas, o CET é igual. Inclua-os em Opções avançadas para ver o custo real.'
      })
    }
  }

  // O valor calculado no modo inverso já é o destaque; não repete aqui.
  const details = [{ label: 'Valor financiado', value: brl.format(result.principal) }]
  if (result.solved !== 'down') details.push({ label: 'Entrada', value: brl.format(result.down) })
  if (!result.solved && paymentVaries) details.push({ label: 'Última parcela', value: brl.format(lastPayment) })
  details.push({ label: 'Prazo', value: termLabel })
  if (result.totalBalloon > 0) details.push({ label: 'Pagamentos extras', value: brl.format(result.totalBalloon) })
  if (result.cost && result.cost.totalCost > 0) details.push({ label: result.charges?.upfrontIof > 0 ? 'Seguros, taxas e IOF' : 'Seguros e taxas', value: brl.format(result.cost.totalCost) })
  if (result.charges?.iof > 0) details.push({ label: result.charges.financed > 0 ? 'IOF (financiado)' : 'IOF (pago no ato)', value: brl.format(result.charges.iof) })
  if (result.charges?.financed > 0) details.push({ label: 'Tarifas e IOF no financiamento', value: brl.format(result.charges.financed) })
  if (result.totalCorrection > 0) details.push({ label: 'Correção monetária acumulada', value: brl.format(result.totalCorrection) })

  const showSummary = () => summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <>
      {summaryBelow && (
        <div className="result-peek">
          <div className="result-peek-text">
            <span>{hero.label}</span>
            <strong>{hero.value}</strong>
          </div>
          <button type="button" className="calculate result-peek-btn" onClick={showSummary}>Ver resultado</button>
        </div>
      )}
      <section ref={summaryRef} className="panel summary" aria-labelledby={summaryTitleId}>
        <h2 id={summaryTitleId} className="sr-only">Resumo da simulação</h2>
        <div className="summary-hero">
          <div className="summary-hero-main">
            <span className="summary-hero-label">{hero.label}</span>
            <strong className="summary-hero-value">{hero.value}</strong>
            <span className="summary-hero-sub">{hero.sub}</span>
            {hero.breakdown && <span className="summary-hero-breakdown">{hero.breakdown}</span>}
          </div>
          <div className="status" role="status"><span aria-hidden="true">✓</span> Saldo liquidado</div>
        </div>

        <div className="stat-grid">
          {stats.map(stat => (
            <div key={stat.label} className={`stat${stat.accent ? ' stat-accent' : ''}`}>
              <span className="stat-label">{stat.label}</span>
              <strong className="stat-value">{stat.value}</strong>
              {stat.note && <small className="stat-note">{stat.note}</small>}
            </div>
          ))}
        </div>

        <dl className="summary-details">
          {details.map(item => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
        {!result.solved && <IncomeCommitment income={income} result={result} />}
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
      {afterSummary}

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
              <p className="panel-subtitle tight">Parcela, extras e total do mês (eixo da esquerda) e saldo devedor (direita).</p>
            </div>
            <ChartExpandButton onClick={paymentExpand.toggle} expanded={paymentExpand.expanded} />
          </div>
          <div className="chart-wrap">
            <canvas ref={paymentRef} role="img" aria-label="Evolução dos desembolsos" />
          </div>
        </section>
        <section className="panel breakdown">
          <h2 className="panel-title">Composição do pagamento</h2>
          <p className="panel-subtitle">Para onde vai o dinheiro que você paga.</p>
          <div className="donut-wrap"><canvas ref={breakdownRef} role="img" aria-label="Composição do pagamento" /></div>
          <div className="legend">
            <div className="legend-line"><span><i className="swatch swatch-principal" aria-hidden="true" />Principal financiado</span><strong>{brl.format(result.principal)}</strong></div>
            <div className="legend-line"><span><i className="swatch swatch-interest" aria-hidden="true" />Juros</span><strong>{brl.format(result.totalInterest)}</strong></div>
            <div className="legend-line"><span><i className="swatch swatch-down" aria-hidden="true" />Entrada</span><strong>{brl.format(result.down)}</strong></div>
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
                {result.totalCorrection > 0 && <th scope="col">Correção</th>}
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
