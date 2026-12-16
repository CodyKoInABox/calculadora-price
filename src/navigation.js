/**
 * Páginas do site. As de `group: 'main'` aparecem como abas no topo; as de
 * `group: 'more'` ficam no menu "Mais ferramentas" (só aparece quando existe
 * alguma). `short` é o rótulo das abas no celular. Para criar uma página nova: inclua aqui e registre o componente em
 * PAGES no Shell.jsx e uma página em src/seo/pages.js. A URL pública de cada tela é
 * o caminho da sua página em seo/pages.js; o hash é o endereço antigo (#taxa…), que
 * continua funcionando com um redirecionamento. Não mude os hashes existentes.
 */
import { NOT_FOUND_PAGE, pageForView, pageFromPath, pagePath } from './seo/pages.js'

export const VIEWS = [
  {
    id: 'calculadora',
    hash: '',
    label: 'Simular financiamento',
    short: 'Simular',
    description: 'Parcela, total pago e juros, com curva de parcelas e comparações.',
    group: 'main'
  },
  {
    id: 'taxa',
    hash: '#taxa',
    label: 'Descobrir a taxa',
    short: 'Taxa',
    description: 'Taxa de juros e CET embutidos numa oferta "N vezes de R$ X".',
    group: 'main'
  },
  {
    id: 'antecipacao',
    hash: '#antecipacao',
    label: 'Antecipar parcelas',
    short: 'Antecipar',
    description: 'Quanto economiza pagando parcelas ou parte do saldo antes.',
    group: 'main'
  },
  {
    id: 'cobranca',
    hash: '#cobranca',
    label: 'Parcelas em atraso',
    short: 'Atrasos',
    description: 'Valor exigível do saldo com parcelas vencidas e encargos.',
    group: 'main'
  },
  {
    id: 'portabilidade',
    hash: '#portabilidade',
    label: 'Portabilidade ou refinanciamento',
    short: 'Portabilidade',
    description: 'Vale levar o saldo para outra taxa? Parcela, total e retorno dos custos.',
    group: 'more'
  },
  {
    id: 'alugar',
    hash: '#alugar-ou-comprar',
    label: 'Alugar ou comprar?',
    short: 'Alugar',
    description: 'Patrimônio de quem compra financiado × quem aluga e investe a diferença.',
    group: 'more'
  }
]

export const HOME_VIEW = 'calculadora'

export const mainViews = views => views.filter(view => view.group === 'main')
export const moreViews = views => views.filter(view => view.group === 'more')

/**
 * Rota de um endereço: a página (seo/pages.js) e a tela a mostrar. Endereços antigos
 * com hash (/calculadora-price/?pv=…#taxa) trazem `redirect`: o caminho novo, com a
 * mesma query, para usar em location.replace. Caminho desconhecido → NOT_FOUND_PAGE.
 */
export function routeFromLocation({ pathname, search = '', hash = '' }, views = VIEWS) {
  const legacy = hash ? views.find(view => view.hash && view.hash === hash) : null
  if (legacy) return { page: pageForView(legacy.id), view: legacy.id, redirect: pagePath(pageForView(legacy.id)) + search }
  const page = pageFromPath(pathname) ?? NOT_FOUND_PAGE
  return { page, view: page.view, redirect: null }
}

/** Caminho público de uma tela ('/calculadora-price/descobrir-taxa-de-juros/'). */
export const viewPath = view => pagePath(pageForView(view))

/** Página aberta para um location.hash (ex.: '#antecipacao'); desconhecido → simulador. */
export function viewFromHash(hash, views = VIEWS) {
  const match = views.find(view => view.hash && view.hash === hash)
  return match ? match.id : HOME_VIEW
}
