import { useId } from 'react'

function yearsLabel(months) {
  const n = Math.floor(Number(months))
  if (!Number.isFinite(n) || n <= 0) return null
  const years = Math.floor(n / 12)
  const rest = n % 12
  const parts = []
  if (years) parts.push(`${years} ${years === 1 ? 'ano' : 'anos'}`)
  if (rest) parts.push(`${rest} ${rest === 1 ? 'mês' : 'meses'}`)
  return parts.join(' e ')
}

/** Prazo em meses, com a conversão em anos logo abaixo. */
export default function TermField({ id, value, onChange }) {
  const hintId = useId()
  const years = yearsLabel(value)
  return (
    <div className="field">
      <label htmlFor={id}>Prazo</label>
      <div className="input-wrap">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          value={value}
          min={1}
          max={600}
          className="has-suffix"
          aria-describedby={years ? hintId : undefined}
          onChange={e => onChange(e.target.value)}
        />
        <span className="suffix">meses</span>
      </div>
      {years && <p id={hintId} className="field-hint">{years}</p>}
    </div>
  )
}
