import { brl } from './format'

const pointName = label => (typeof label === 'number' ? `mês ${label}` : String(label).replace(/^M(\d+)$/, 'mês $1'))
const percent = (value, total) => `${(Math.round((value / total) * 1000) / 10).toString().replace('.', ',')}%`

/**
 * Texto curto que descreve um gráfico para quem não o vê (leitor de tela).
 * Linhas: início, fim e máximo de cada série. Rosca: valor e % de cada fatia.
 * @param {string} title
 * @param {{ type: string, labels: Array<string|number>, datasets: Array<{ label: string, data: number[] }> }} chart
 */
export function describeChart(title, { type, labels = [], datasets = [] }) {
  if (type === 'doughnut' || type === 'pie') {
    const values = datasets[0]?.data ?? []
    const total = values.reduce((sum, v) => sum + (Number(v) || 0), 0)
    if (total <= 0) return title
    const parts = values.map((v, i) => `${labels[i]} ${brl.format(v)} (${percent(v, total)})`)
    return `${title}. ${parts.join('; ')}.`
  }
  const parts = []
  for (const set of datasets) {
    const points = (set.data ?? []).map((v, i) => [Number(v), i]).filter(([v]) => Number.isFinite(v))
    if (!points.length || points.every(([v]) => v === 0)) continue
    const [first, firstIndex] = points[0]
    const [last, lastIndex] = points[points.length - 1]
    const [max, maxIndex] = points.reduce((best, p) => (p[0] > best[0] ? p : best))
    // O máximo só é citado quando fica no meio da série (ex.: curva que sobe e desce).
    const peak = max > Math.max(first, last) + 0.01 ? `, máximo ${brl.format(max)} (${pointName(labels[maxIndex] ?? maxIndex)})` : ''
    parts.push(
      `${set.label}: de ${brl.format(first)} (${pointName(labels[firstIndex] ?? firstIndex)}) a ${brl.format(last)} (${pointName(labels[lastIndex] ?? lastIndex)})${peak}`
    )
  }
  return parts.length ? `${title}. ${parts.join('. ')}.` : title
}

/** Põe a descrição no canvas (role="img") depois que o Chart.js desenha. */
export function labelChart(canvas, title, chart) {
  if (!canvas || !chart) return
  canvas.setAttribute('aria-label', describeChart(title, { type: chart.config?.type, labels: chart.data?.labels, datasets: chart.data?.datasets }))
}
