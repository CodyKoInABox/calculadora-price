import { parseMoney } from './engine/math'
import { number } from './format'

/** "36" -> "3 anos"; "40" -> "3 anos e 4 meses". Vazio para prazo inválido. */
export function termInYears(months) {
  const n = Math.floor(Number(months))
  if (!Number.isFinite(n) || n <= 0) return null
  const years = Math.floor(n / 12)
  const rest = n % 12
  const parts = []
  if (years) parts.push(`${years} ${years === 1 ? 'ano' : 'anos'}`)
  if (rest) parts.push(`${rest} ${rest === 1 ? 'mês' : 'meses'}`)
  return parts.join(' e ')
}

/** Dica sob a entrada: percentual do bem e quanto sobra para financiar. */
export function downPaymentHint(propertyValue, downPayment) {
  const property = parseMoney(propertyValue)
  const down = parseMoney(downPayment)
  if (!(property > 0) || down < 0 || down > property) return undefined
  const pct = Math.round((down / property) * 1000) / 10
  return `${String(pct).replace('.', ',')}% do valor · financia R$ ${number.format(property - down)}`
}
