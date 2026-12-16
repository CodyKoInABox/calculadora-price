import { useId } from 'react'
import { termInYears } from '../formHints'


/** Prazo em meses, com a conversão em anos logo abaixo. */
export default function TermField({ id, value, onChange }) {
  const hintId = useId()
  const years = termInYears(value)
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
