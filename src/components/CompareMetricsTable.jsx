import { betterIndex, formatDelta, formatValue } from '../compareMetrics'

/**
 * Tabela de duas colunas (Price × SAC ou A × B) com a diferença da segunda menos a primeira.
 * A célula vencedora de cada linha ganha destaque e o texto "melhor" para leitores de tela.
 */
export default function CompareMetricsTable({ caption, columns, rows }) {
  return (
    <div className="compare-metrics-table">
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">Indicador</span></th>
            {columns.map(column => (
              <th scope="col" key={column.title} className={column.className}>{column.title}</th>
            ))}
            <th scope="col">{columns[1].short} − {columns[0].short}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(row => {
            const best = betterIndex(row)
            const delta = row.values[1] - row.values[0]
            const deltaGood = best === 1 ? 'good' : best === 0 ? 'bad' : ''
            return (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                {row.values.map((value, i) => (
                  <td key={columns[i].title} className={best === i ? 'is-better' : undefined}>
                    {formatValue(row.kind, value)}
                    {best === i && <span className="sr-only"> (melhor)</span>}
                  </td>
                ))}
                <td className={`delta ${deltaGood}`.trim()}>{formatDelta(row.kind, delta)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
