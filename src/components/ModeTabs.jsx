const TABS = [
  { id: 'simulate', label: 'Simular', modes: ['price', 'growing'], target: 'price' },
  { id: 'compare', label: 'Price × SAC', modes: ['compare'], target: 'compare' },
  { id: 'ab', label: 'A vs B', modes: ['ab'], target: 'ab' }
]

const HINTS = {
  simulate: 'Uma simulação: parcela, total pago, juros e tabela mês a mês.',
  compare: 'Mesmo bem, taxa e prazo nos dois sistemas: veja qual sai mais barato.',
  ab: 'Duas propostas independentes, cada uma com entrada, prazo, taxa e extras próprios.'
}

/** Escolhe o tipo de análise: simulação simples, Price × SAC ou dois cenários. */
export default function ModeTabs({ mode, onSelect }) {
  const current = TABS.find(tab => tab.modes.includes(mode)) ?? TABS[0]
  return (
    <div className="mode-bar">
      <div className="mode-tabs" role="group" aria-label="Tipo de análise">
        {TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            className={tab === current ? 'active' : ''}
            aria-pressed={tab === current}
            onClick={() => {
              if (tab !== current) onSelect(tab.target)
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <p className="mode-hint">{HINTS[current.id]}</p>
    </div>
  )
}
