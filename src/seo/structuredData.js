/**
 * Dados estruturados (schema.org, JSON-LD) de cada página: o site, o aplicativo
 * (gratuito, sem avaliações inventadas), a página, a trilha, as perguntas
 * frequentes e, na curva de parcelas, o passo a passo (HowTo).
 */
import { HOME_PAGE, SITE_NAME, SITE_URL, pageUrl } from './pages.js'
import { ogImageUrl } from './og.js'

export const REPO_URL = 'https://github.com/CodyKoInABox/calculadora-price'
const AUTHOR_ID = SITE_URL + '#autor'
const SITE_ID = SITE_URL + '#site'
const APP_ID = SITE_URL + '#app'

export function structuredData(page, content) {
  const url = pageUrl(page)
  const graph = [
    { '@type': 'Person', '@id': AUTHOR_ID, name: 'CodyKoInABox', url: 'https://github.com/CodyKoInABox' },
    { '@type': 'WebSite', '@id': SITE_ID, url: SITE_URL, name: SITE_NAME, inLanguage: 'pt-BR', publisher: { '@id': AUTHOR_ID } },
    {
      '@type': 'WebApplication',
      '@id': APP_ID,
      name: SITE_NAME,
      url: SITE_URL,
      description: HOME_PAGE.description,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Qualquer (navegador)',
      browserRequirements: 'Requer JavaScript',
      inLanguage: 'pt-BR',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
      license: REPO_URL + '/blob/main/LICENSE',
      codeRepository: REPO_URL,
      author: { '@id': AUTHOR_ID },
      image: ogImageUrl(HOME_PAGE)
    },
    {
      '@type': 'WebPage',
      '@id': url + '#pagina',
      url,
      name: page.title,
      description: page.description,
      inLanguage: 'pt-BR',
      isPartOf: { '@id': SITE_ID },
      about: { '@id': APP_ID },
      primaryImageOfPage: ogImageUrl(page),
      ...(page.slug ? { breadcrumb: { '@id': url + '#trilha' } } : {})
    }
  ]
  if (page.slug) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': url + '#trilha',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: HOME_PAGE.crumb, item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: page.crumb, item: url }
      ]
    })
  }
  if (content?.faq?.length) {
    graph.push({
      '@type': 'FAQPage',
      '@id': url + '#perguntas',
      inLanguage: 'pt-BR',
      mainEntity: content.faq.map(item => ({ '@type': 'Question', name: item.q, acceptedAnswer: { '@type': 'Answer', text: item.a } }))
    })
  }
  if (content?.howTo) {
    graph.push({
      '@type': 'HowTo',
      '@id': url + '#como-usar',
      name: content.howTo.name,
      inLanguage: 'pt-BR',
      tool: { '@type': 'HowToTool', name: SITE_NAME },
      step: content.howTo.steps.map((text, index) => ({ '@type': 'HowToStep', position: index + 1, text, url: url + '#seo-article' }))
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

/** JSON seguro dentro de <script>: '<' vira \u003c. */
export const jsonLdScript = data => '<script type="application/ld+json">' + JSON.stringify(data).replace(/</g, '\\u003c') + '</script>'
