// O que a pessoa quer fazer no simulador. "Simular" é o padrão; as comparações
// ficam ao lado, com nomes que dizem o que cada uma responde.
export const GOALS = [
  {
    id: 'simulate',
    label: 'Simular',
    modes: ['price', 'sac', 'growing'],
    target: 'price',
    hint: 'Parcela, total pago e juros de um financiamento, com parcelas fixas (Price), decrescentes (SAC) ou numa curva que você desenha.'
  },
  {
    id: 'compare',
    label: 'Price ou SAC?',
    modes: ['compare'],
    target: 'compare',
    hint: 'O mesmo financiamento com parcelas fixas (Price) e decrescentes (SAC): veja qual sai mais barato.'
  },
  {
    id: 'ab',
    label: 'Comparar propostas',
    modes: ['ab'],
    target: 'ab',
    hint: 'Duas ofertas lado a lado (bancos, prazos ou taxas diferentes), cada uma com seus dados.'
  }
]

/** Escolhe o objetivo: simular, decidir entre Price e SAC ou comparar duas propostas. */
export default function ModeTabs({ mode, onSelect }) {
  const current = GOALS.find(goal => goal.modes.includes(mode)) ?? GOALS[0]
  return (
    <div className="mode-bar">
      <span className="mode-label" id="mode-tabs-label">O que você quer fazer?</span>
      <div className="mode-tabs" role="group" aria-labelledby="mode-tabs-label">
        {GOALS.map(goal => (
          <button
            key={goal.id}
            type="button"
            className={goal === current ? 'active' : ''}
            aria-pressed={goal === current}
            onClick={() => {
              if (goal !== current) onSelect(goal.target)
            }}
          >
            {goal.label}
          </button>
        ))}
      </div>
      <p className="mode-hint">{current.hint}</p>
    </div>
  )
}
