import { useId } from 'react'
import { formatMoneyInput, number } from '../format'

/** Campo em reais (R$) com rótulo, dica opcional e modo somente leitura para valores calculados. */
export default function MoneyField({ id, label, value, onChange, hint, readOnly = false, placeholder }) {
  const hintId = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        <span className="prefix">R$</span>
        <input
          id={id}
          className="has-prefix"
          inputMode="decimal"
          autoComplete="off"
          value={readOnly && typeof value === 'number' ? number.format(value) : value}
          placeholder={placeholder}
          readOnly={readOnly}
          aria-readonly={readOnly || undefined}
          aria-describedby={hint ? hintId : undefined}
          onChange={readOnly ? undefined : e => onChange(formatMoneyInput(e.target.value))}
        />
      </div>
      {hint && <p id={hintId} className="field-hint">{hint}</p>}
    </div>
  )
}
