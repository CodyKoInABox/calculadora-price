import { routeFromLocation } from '../navigation'
import { HOME_PAGE } from '../seo/pages.js'

const currentPage = () => (typeof window === 'undefined' ? HOME_PAGE : routeFromLocation(window.location).page)

/**
 * Título (h1) e chamada da tela, os mesmos do HTML estático da página
 * (seo/pages.js): a tela do simulador tem um h1 por endereço (curva, SAC…).
 */
export default function PageHead() {
  const page = currentPage()
  return (
    <header className="page-head">
      <h1>{page.h1}</h1>
      <p className="page-lead">{page.lead}</p>
    </header>
  )
}
