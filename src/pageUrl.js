/**
 * Estado das páginas de ferramentas na URL (?chave=valor#pagina), para links compartilháveis.
 * Cada página usa chaves próprias, diferentes das do simulador (pv, dp, n, i…).
 */

/** Valor em reais da URL ("1234.5") para o texto do campo ("1.234,50"); vazio se inválido. */
export function moneyFromParam(value, format) {
  if (value == null || value === '') return ''
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? format(parsed) : ''
}

/** Número do campo para a URL, com até 2 casas; null se vazio ou zero. */
export function moneyToParam(value) {
  if (!Number.isFinite(value) || value <= 0) return null
  return String(Math.round(value * 100) / 100)
}

/** Troca a query da página atual sem criar entrada no histórico. */
export function replacePageQuery(params) {
  if (typeof window === 'undefined') return
  const query = params.toString()
  const url = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
  if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState(null, '', url)
  }
}

/** Abre outra página (hash) com uma query, avisando o Shell pelo evento popstate. */
export function openPage(hash, params) {
  const query = params ? params.toString() : ''
  window.history.pushState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}${hash}`)
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.scrollTo({ top: 0 })
}
