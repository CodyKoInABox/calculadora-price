/** Agrupa as opções avançadas num bloco recolhível, aberto quando alguma já está em uso. */
export default function AdvancedOptions({ activeCount = 0, summary, children }) {
  return (
    <details className="advanced" open={activeCount > 0 || undefined}>
      <summary>
        <span className="advanced-title">
          Opções avançadas
          {activeCount > 0 && <span className="count-badge">{activeCount} {activeCount === 1 ? 'ativa' : 'ativas'}</span>}
        </span>
        <small>{summary}</small>
      </summary>
      <div className="advanced-body">{children}</div>
    </details>
  )
}
