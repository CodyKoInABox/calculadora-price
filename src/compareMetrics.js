import { brl, number, percentAa } from './format'

export function formatValue(kind, value) {
  if (!Number.isFinite(value)) return '—'
  if (kind === 'pct') return percentAa(value)
  if (kind === 'months') return `${value} meses`
  return brl.format(value)
}

export function formatDelta(kind, delta) {
  if (!Number.isFinite(delta) || Math.abs(delta) < 0.005) return '='
  const sign = delta > 0 ? '+' : '−'
  const abs = Math.abs(delta)
  if (kind === 'pct') return `${sign}${number.format(abs * 100)} p.p.`
  if (kind === 'months') return `${sign}${abs} meses`
  return `${sign}${brl.format(abs)}`
}

/** Qual coluna (0 ou 1) é a melhor na linha, ou -1 quando empata ou não há critério. */
export function betterIndex(row) {
  const [a, b] = row.values
  if (!row.better || !Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a - b) < 0.005) return -1
  const lowerWins = row.better === 'lower'
  return (a < b) === lowerWins ? 0 : 1
}
